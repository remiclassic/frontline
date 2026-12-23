"""Sample the benchmark GPU engine and total competing work. Windows only."""
import ctypes as C, sys, time, json, re
from ctypes import wintypes as W
p=C.WinDLL('pdh')
q,c=W.HANDLE(),W.HANDLE()
class Value(C.Structure):
 _fields_=[('status',W.DWORD),('value',C.c_double)]
class Item(C.Structure):
 _fields_=[('name',C.c_wchar_p),('val',Value)]
assert not p.PdhOpenQueryW(None,0,C.byref(q))
assert not p.PdhAddEnglishCounterW(q,r'\GPU Engine(*)\Utilization Percentage',0,C.byref(c))
def sample():
 assert not p.PdhCollectQueryData(q)
 size,n=W.DWORD(),W.DWORD()
 get=p.PdhGetFormattedCounterArrayW
 get(c,0x200,C.byref(size),C.byref(n),None)
 buf=C.create_string_buffer(size.value)
 if get(c,0x200,C.byref(size),C.byref(n),buf):return
 values={}
 for item in C.cast(buf,C.POINTER(Item))[:n.value]:
  m=re.match(r'pid_(\d+)_(.*engtype_3d)$',item.name,re.I)
  if m and item.val.status in (0,1):
   v=values.setdefault(m[2],[0,0])
   v[int(m[1]!=sys.argv[1])]+=item.val.value
 if values:
  own,other=max(values.values(),key=lambda v:v[0])
  if own>0: print(json.dumps([round(time.time()*1000),round(own,2),round(other,2)]),flush=True)
for i in range(int(sys.argv[2])):
 sample()
 time.sleep(.5)
