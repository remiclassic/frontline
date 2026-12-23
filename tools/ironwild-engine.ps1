Add-Type -TypeDefinition @"
using System;
using System.IO;
using System.Runtime.InteropServices;
using System.Threading;
using System.Globalization;
public class GPUWatch {
 [DllImport("pdh.dll")] static extern uint PdhOpenQueryW(IntPtr s,IntPtr d,out IntPtr q);
 [DllImport("pdh.dll",CharSet=CharSet.Unicode)] static extern uint PdhAddEnglishCounterW(IntPtr q,string p,IntPtr d,out IntPtr c);
 [DllImport("pdh.dll")] static extern uint PdhCollectQueryData(IntPtr q);
 [DllImport("pdh.dll")] static extern uint PdhGetFormattedCounterArrayW(IntPtr c,uint fmt,ref uint size,out uint items,IntPtr values);
 public static void Watch(){
  IntPtr q,c;
  if(PdhOpenQueryW(IntPtr.Zero,IntPtr.Zero,out q)!=0 || PdhAddEnglishCounterW(q,@"\GPU Engine(*)\Utilization Percentage",IntPtr.Zero,out c)!=0)throw new Exception("GPU counters unavailable");
  uint cap=4194304;
  var mem=Marshal.AllocHGlobal((int)cap);
  using(var f=new StreamWriter("output/ironwild-final/activity.log",true)){
   PdhCollectQueryData(q);
   while(true){
    Thread.Sleep(500);
    uint n,b=cap;
    if(PdhCollectQueryData(q)!=0 || PdhGetFormattedCounterArrayW(c,512,ref b,out n,mem)!=0) continue;
    f.Write(DateTimeOffset.UtcNow.ToUnixTimeMilliseconds());
    for(int i=0;i<n;i++){
     IntPtr p=mem+i*24;
     if(Marshal.ReadInt32(p,8)>1)continue;
     double v=BitConverter.Int64BitsToDouble(Marshal.ReadInt64(p,16));
     if(v>=0.001)f.Write(" "+Marshal.PtrToStringUni(Marshal.ReadIntPtr(p))+"="+v.ToString("F3",CultureInfo.InvariantCulture));
    }
    f.WriteLine();f.Flush();
   }
  }
 }
}
"@
[GPUWatch]::Watch()
