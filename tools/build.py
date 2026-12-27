"""Build the signed pilot APK with stock Android SDK tools and JDK 17."""
from pathlib import Path
import json, os, shutil, secrets, subprocess, hashlib, sys, tempfile, zipfile
BASE=Path(__file__).resolve().parents[1]
os.chdir(BASE)
local=BASE/'.local'
sdk=Path(os.environ.get('ANDROID_HOME') or local/'sdk')
jdk=Path(os.environ['JAVA_HOME']) if 'JAVA_HOME' in os.environ else next((local/'java').glob('jdk*'))
bt=sdk/'build-tools'/'35.0.0'
android=sdk/'platforms'/'android-35'/'android.jar'
suffix='.exe' if os.name=='nt' else ''
def run(*args):
    # AAPT2 on Windows can misinterpret accented characters in absolute paths.
    def arg(x):
        return str(x.relative_to(BASE)) if isinstance(x,Path) and x.is_relative_to(BASE) else str(x)
    subprocess.run([arg(x) for x in args],check=True)
def java(cmd):return jdk/'bin'/(cmd+suffix)
def a(cmd):return bt/(cmd+suffix)
def signer(*args):run(java('java'),'-jar',bt/'lib'/'apksigner.jar',*args)
out=BASE/'out'
out.mkdir(exist_ok=True)
for path in [bt,android,jdk]:
    if not path.exists():raise SystemExit('Missing Android 35 or JDK 17 toolchain')
key=local/'pilot.jks'
pw=local/'signing-password'
with tempfile.TemporaryDirectory(dir=local) as t:
    temp=Path(t)
    assets=temp/'assets'
    assets.mkdir()
    for name in ['index.html','ui.css','journal.css','plan.css','water.css','hydro.js','water.js',
                 'plan.js','journal.js','core.js','app.js','map.js','atlas.js','atlas.css']:
        shutil.copyfile(BASE/'app/assets'/name,assets/name)
    from ohre_catalog import assemble, RESULT, OSM
    assemble('--core' in sys.argv)
    for name in ['atlas.json','links.json']:
        shutil.copyfile(RESULT/name,assets/name)
    atlas=json.loads((RESULT/'atlas.json').read_bytes())
    for pic in atlas['photos'].values():
        path=Path(pic['file'])
        if path.name!=pic['file'] or path.suffix!='.jpg':raise ValueError('photo path')
        shutil.copyfile(RESULT/path,assets/path)
    shutil.copyfile(OSM,assets/'osm.json')
    shutil.copyfile(local/'geometry2.json',assets/'geometry.json')
    for name in ['water.json','stations.json']:
        data=json.loads((local/name).read_bytes())
        if not data:raise ValueError(name)
        shutil.copyfile(local/name,assets/name)
    # No arbitrary build-directory content is copied to the package.
    run(a('aapt2'),'compile','--dir','app/res','-o',temp/'res.zip')
    run(a('aapt2'),'link','--manifest','app/AndroidManifest.xml','-I',android,'-A',assets,
        '-o',temp/'base.apk',temp/'res.zip')
    cls=temp/'classes'
    cls.mkdir()
    run(java('javac'),'--release','8','-classpath',android,'-encoding','UTF-8',
        '-g:none','-d',cls,*sorted(Path('app/src').rglob('*.java')))
    run(java('java'),'-cp',bt/'lib'/'d8.jar','com.android.tools.r8.D8','--release','--min-api','26',
        '--lib',android,'--output',temp,*sorted(cls.rglob('*.class')))
    with zipfile.ZipFile(temp/'base.apk','a') as z:z.write(temp/'classes.dex','classes.dex')
    run(a('zipalign'),'-f','-p','4',temp/'base.apk',temp/'aligned.apk')
    if not key.exists():
        if not pw.exists():pw.write_text(secrets.token_urlsafe(36),encoding='ascii')
        run(java('keytool'),'-genkeypair','-keystore',key,'-storetype','PKCS12','-alias','pilot',
            '-storepass:file',pw,'-keyalg','RSA','-keysize','3072','-validity','3650','-dname','CN=Vodni cesty test')
    apk=temp/'Vodni-cesty-0.2.0.apk'
    signer('sign','--ks',key,'--ks-key-alias','pilot','--ks-pass','file:'+str(pw.relative_to(BASE)),
           '--v4-signing-enabled','false','--out',apk,temp/'aligned.apk')
    signer('verify','--verbose','--print-certs',apk)
    run(a('zipalign'),'-c','4',apk)
    run(sys.executable,'tests/check_apk.py',apk)
    digest=hashlib.sha256(apk.read_bytes()).hexdigest()
    os.replace(apk,out/apk.name)
    (out/(apk.name+'.sha256')).write_text(digest+'  '+apk.name+'\n',encoding='ascii')
    print(apk.name,digest)
