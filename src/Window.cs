using System;
using System.IO;
using System.Drawing;
using System.Windows.Forms;
using System.Threading;
using System.Runtime.InteropServices;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
using System.Threading.Tasks;

sealed class Desk : Form {
    [DllImport("user32.dll")] static extern bool RegisterHotKey(IntPtr h, int id, uint mods, uint key);
    [DllImport("user32.dll")] static extern bool UnregisterHotKey(IntPtr h, int id);
    [DllImport("user32.dll")] static extern bool ReleaseCapture();
    [DllImport("user32.dll")] static extern IntPtr SendMessage(IntPtr h,int m,IntPtr w,IntPtr l);
    [DllImport("user32.dll")] static extern bool SetProcessDpiAwarenessContext(IntPtr context);
    [DllImport("dwmapi.dll")] static extern int DwmSetWindowAttribute(IntPtr h,int id,ref int a,int size);
    static readonly string root=AppDomain.CurrentDomain.BaseDirectory;
    static readonly string user=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"CoNho");
    static bool test;
    const string origin="https://conho.example/";
    WebView2 view=new WebView2();
    NotifyIcon tray=new NotifyIcon();
    bool mini=false, ready=false;
    int zoom=1;
    string shortcut="Khay hệ thống";
    float dpi;
    string prefs=Path.Combine(user,"window.txt");
    static EventWaitHandle wake;
    [STAThread] static void Main(string[] args){
        test=Array.IndexOf(args,"--smoke")>=0;
        try{ SetProcessDpiAwarenessContext(new IntPtr(-4)); }catch(EntryPointNotFoundException){}
        bool first;
        wake=new EventWaitHandle(false,EventResetMode.AutoReset,"Local\\CoNho.Wake"+(test?".Test":""),out first);
        if(!first){wake.Set();return;}
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        Directory.CreateDirectory(user);
        Application.Run(new Desk());
        wake.Dispose();
    }
    Desk(){
        Text="Cờ Nhỏ";
        FormBorderStyle=FormBorderStyle.None;
        StartPosition=FormStartPosition.Manual;
        BackColor=Color.FromArgb(19,25,30);
        Icon=new Icon(Path.Combine(root,"brand.ico"));
        TopMost=!test;
        if(test){Opacity=0;ShowInTaskbar=false;}
        using(Graphics g=Graphics.FromHwnd(IntPtr.Zero)){dpi=g.DpiX/96f;}
        Location=new Point(-1,-1);
        if(!test && File.Exists(prefs))try{
            string[] p=File.ReadAllText(prefs).Split(',');
            mini=p[0]=="1";TopMost=p[1]=="1";zoom=Math.Max(0,Math.Min(2,int.Parse(p[2])));
            Location=new Point(int.Parse(p[3]),int.Parse(p[4]));
        }catch{}
        LayoutWindow(true);
        view.Dock=DockStyle.Fill;
        view.DefaultBackgroundColor=BackColor;
        Controls.Add(view);
        Shown+=Start;
        FormClosing+=delegate{
            if(!test){
                try{File.WriteAllText(prefs,String.Join(",",mini?"1":"0",TopMost?"1":"0",zoom,Left,Top));}catch{}
                UnregisterHotKey(Handle,1);
                tray.Visible=false;
            }
            tray.Dispose();
        };
    }
    void LayoutWindow(bool initial){
        Rectangle area=Screen.FromPoint(new Point(Left+10,Top+10)).WorkingArea;
        int w=mini?new int[]{292,352,432}[zoom]:new int[]{762,878,1000}[zoom];
        int h=mini?w+92:w-264;
        int width=Math.Min(area.Width,(int)Math.Round(w*dpi));
        int height=Math.Min(area.Height,(int)Math.Round(h*dpi));
        int x=Left, y=Top;
        if(initial && x==-1 && y==-1){
            x=area.Right-width-24;y=area.Bottom-height-32;
        }else if(!initial){
            if(Left+Width/2>area.Left+area.Width/2)x=Right-width;
            if(Top+Height/2>area.Top+area.Height/2)y=Bottom-height;
        }
        Bounds=new Rectangle(Math.Max(area.Left,Math.Min(area.Right-width,x)),Math.Max(area.Top,Math.Min(area.Bottom-height,y)),width,height);
        if(ready) view.ZoomFactor=Math.Min(1.0,Math.Min(width/(dpi*w),height/(dpi*h)));
    }
    void State(){
        if(!ready)return;
        view.CoreWebView2.PostWebMessageAsString(String.Join("|","window",mini?"1":"0",TopMost?"1":"0",shortcut,Visible?"1":"0",zoom));
    }
    void Reveal(){
        Show();Activate();view.Focus();State();
    }
    void Toggle(){
        if(!Visible){Reveal();return;}
        Hide();State();
    }
    protected override void WndProc(ref Message m){
        if(m.Msg==0x0312 && m.WParam.ToInt32()==1){Toggle();return;}
        base.WndProc(ref m);
        if(m.Msg==0x02E0 && ready){
            dpi=(m.WParam.ToInt32()&65535)/96f;
            BeginInvoke(new Action(delegate{LayoutWindow(true);}));
        }
    }
    async void Start(object sender,EventArgs args){
        try{
            try{int corner=2;DwmSetWindowAttribute(Handle,33,ref corner,4);}catch{}
            if(RegisterHotKey(Handle,1,0x4000,(uint)Keys.F8))shortcut="F8";
            else if(RegisterHotKey(Handle,1,0x4003,(uint)Keys.H))shortcut="Ctrl+Alt+H";
            if(!test){
                tray.Icon=Icon;
                tray.Text="Cờ Nhỏ • Ẩn / hiện · "+shortcut;
                tray.MouseClick+=delegate(object s,MouseEventArgs e){if(e.Button==MouseButtons.Left)Toggle();};
                var menu=new ContextMenuStrip();
                menu.Items.Add("Ẩn / hiện",null,delegate{Toggle();});
                menu.Items.Add("Thoát",null,delegate{Close();});
                tray.ContextMenuStrip=menu;tray.Visible=true;
            }
            ThreadPool.RegisterWaitForSingleObject(wake,delegate(object s,bool t){if(!IsDisposed)BeginInvoke(new Action(Reveal));},null,-1,false);
            var env=await CoreWebView2Environment.CreateAsync(null,Path.Combine(user,test?"TestProfile":"Profile"));
            await view.EnsureCoreWebView2Async(env);
            var core=view.CoreWebView2;
            core.Settings.AreDefaultContextMenusEnabled=false;
            core.Settings.IsZoomControlEnabled=false;
            core.Settings.AreBrowserAcceleratorKeysEnabled=false;
            core.Settings.IsStatusBarEnabled=false;
            core.Settings.AreDevToolsEnabled=false;
            core.Settings.IsPinchZoomEnabled=false;
            core.SetVirtualHostNameToFolderMapping("conho.example",Path.Combine(root,"app"),CoreWebView2HostResourceAccessKind.DenyCors);
            core.NavigationStarting+=delegate(object s,CoreWebView2NavigationStartingEventArgs e){if(!e.Uri.StartsWith(origin,StringComparison.Ordinal))e.Cancel=true;};
            core.NewWindowRequested+=delegate(object s,CoreWebView2NewWindowRequestedEventArgs e){e.Handled=true;};
            core.WebMessageReceived+=delegate(object s,CoreWebView2WebMessageReceivedEventArgs e){
                if(!e.Source.StartsWith(origin,StringComparison.Ordinal))return;
                string cmd=e.TryGetWebMessageAsString();
                switch(cmd){
                    case "ready":ready=true;LayoutWindow(true);State();break;
                    case "drag":ReleaseCapture();SendMessage(Handle,0xA1,new IntPtr(2),IntPtr.Zero);break;
                    case "mini":mini=!mini;LayoutWindow(false);State();break;
                    case "zoom":zoom=(zoom+1)%3;LayoutWindow(false);State();break;
                    case "pin":TopMost=!TopMost;State();break;
                    case "hide":Toggle();break;
                    case "exit":Close();break;
                }
            };
            core.Navigate(origin+"index.html");
            if(test)await Smoke();
        }catch(Exception ex){
            if(test)File.WriteAllText(Path.Combine(root,"smoke.txt"),ex.ToString());
            else MessageBox.Show("Không thể mở Cờ Nhỏ. Hãy kiểm tra Microsoft Edge WebView2 Runtime.\n"+ex.Message);
            Close();
        }
    }
    async Task Smoke(){
        for(int n=0;n<80&&!ready;n++)await Task.Delay(100);
        var c=view.CoreWebView2;
        await c.ExecuteScriptAsync("document.querySelector('[data-a=new]').click();document.querySelector('[data-a=start]').click()");
        await c.ExecuteScriptAsync("document.querySelector('[data-sq=e2]').click(); document.querySelector('[data-sq=e4]').click()");
        await Task.Delay(3500);
        string info=await c.ExecuteScriptAsync("document.body.innerText");
        await c.ExecuteScriptAsync("window.chrome.webview.postMessage('mini')");
        await Task.Delay(500);
        info+=await c.ExecuteScriptAsync("document.body.innerText");
        SendMessage(Handle,0x312,new IntPtr(1),IntPtr.Zero);
        await Task.Delay(250);info+=" hidden="+!Visible+" shortcut="+shortcut;
        SendMessage(Handle,0x312,new IntPtr(1),IntPtr.Zero);
        await Task.Delay(250);
        UnregisterHotKey(Handle,1);
        File.WriteAllText(Path.Combine(root,"smoke.txt"),info+" visible="+Visible+" mini="+mini);
        Close();
    }
}
