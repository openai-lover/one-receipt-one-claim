# Integrity pins from the official 0xbow v1.0.2 SDK and v1.0.0 circuit releases.
# Run inside a disposable directory with a copy of these scripts.
import pathlib,hashlib,subprocess,tarfile,shutil
root='https://github.com/0xbow-io/privacy-pools-v2-monorepo/releases/download/'
artifacts={
'0xbow-privacy-pools-v2-sdk-1.0.2.tgz':'43e4519c52f70ab7124f7efc21b1255d984150cfcee5575b1ec8dd144638b238',
'circuit-deposit-v1.0.0.tar.gz':'15b5e3d8f18275d16a211abe0ae29a29bf47b391bfb69ad5674b5ee41628a60b',
'circuit-transact_1x1-v1.0.0.tar.gz':'36daec450dc5c26ac6ad29d39244e75394c687869f1c0e6ff796515bbee0f2f2'}
def fetch(item):
 f,digest=item
 dst=pathlib.Path(f)
 url=root+('v1.0.2' if f.endswith('tgz') else 'v1.0.0')+'/'+f
 if not dst.exists():subprocess.run(['curl','-sSfL','--max-time','90',url,'-o',f],check=True)
 if hashlib.sha256(dst.read_bytes()).hexdigest()!=digest:raise ValueError('release hash mismatch')
 subprocess.run(['tar','-xzf',f],check=True)
 print(f,'verified')
for asset in artifacts.items():fetch(asset)
commit='61fac03acd1fc306164ddc234f7fac4147d04493'
dst=pathlib.Path('upstream.tar.gz')
url='https://codeload.github.com/0xbow-io/privacy-pools-v2-monorepo/tar.gz/'+commit
if not dst.exists():subprocess.run(['curl','-sSfL','--max-time','90',url,'-o',str(dst)],check=True)
if hashlib.sha256(dst.read_bytes()).hexdigest()!='422019469ff0be63b562672b39497cb9e754d41daf92a43f4bb4f175b9ee3abb':
 raise ValueError('source archive changed')
with tarfile.open(dst) as source:
 for item in source:
  if not item.isfile() or '/packages/contracts/src/' not in item.name:continue
  out=pathlib.Path(item.name.split('/',1)[1])
  if out.is_absolute() or '..' in out.parts:raise ValueError('invalid archive path')
  out.parent.mkdir(parents=True,exist_ok=True)
  with source.extractfile(item) as inp, out.open('wb') as target:shutil.copyfileobj(inp,target)
print('Compiler input verified')
