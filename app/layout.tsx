// app/layout.tsx
import type { Metadata } from 'next';
import {
  Syne,
  Noto_Serif_Thai,
  Plus_Jakarta_Sans,
  Space_Mono,
} from 'next/font/google';
import './globals.css';
import { BrandInkFilterDefs } from '@/components/brand/BrandInkFilterDefs';
import { BrandContextProvider } from '@/components/brand/BrandContextProvider';

const syne = Syne({
  subsets: ['latin'],
  variable: '--font-syne',
  weight: ['700', '800'],
  display: 'swap',
});

const notoSerifThai = Noto_Serif_Thai({
  subsets: ['latin'],
  variable: '--font-noto-serif-thai',
  weight: ['400'],
  display: 'swap',
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-plus-jakarta',
  display: 'swap',
});

const spaceMono = Space_Mono({
  subsets: ['latin'],
  variable: '--font-space-mono',
  weight: ['400', '700'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Greenville DIY Archive & Barter Market',
  description:
    'Upstate South Carolina and Carolinas DIY skate, underground music, 24-bit FLAC archive, and zero-fee artist barter market.',
  openGraph: {
    title: 'Greenville DIY Archive & Barter Market',
    description:
      'Upstate South Carolina and Carolinas DIY skate, underground music, 24-bit FLAC archive, and zero-fee artist barter market.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Greenville DIY Archive & Barter Market',
    description:
      'Upstate South Carolina and Carolinas DIY skate, underground music, 24-bit FLAC archive, and zero-fee artist barter market.',
  },
};

const DEV_HMR_QUIET_SCRIPT = [
  '(function(){',
  'if(typeof window==="undefined"||window.__gvlHmrQuieted)return;',
  'window.__gvlHmrQuieted=true;',
  'function isDevTransportUrl(u){',
  'var s=String(u||"");',
  'return s.indexOf("/_next/webpack-hmr")!==-1||s.indexOf("/__nextjs_")!==-1||s.indexOf(".hot-update.")!==-1||s.indexOf("/_next/static/development/")!==-1;',
  '}',
  'if(window.WebSocket){',
  'var NativeWS=window.WebSocket;',
  'function QuietHmrSocket(url){',
  'this.url=String(url||"");',
  'this.readyState=1;',
  'this.protocol="";',
  'this.extensions="";',
  'this.bufferedAmount=0;',
  'this.binaryType="blob";',
  'this.onopen=null;',
  'this.onmessage=null;',
  'this.onerror=null;',
  'this.onclose=null;',
  '}',
  'QuietHmrSocket.CONNECTING=0;QuietHmrSocket.OPEN=1;QuietHmrSocket.CLOSING=2;QuietHmrSocket.CLOSED=3;',
  'QuietHmrSocket.prototype.CONNECTING=0;QuietHmrSocket.prototype.OPEN=1;QuietHmrSocket.prototype.CLOSING=2;QuietHmrSocket.prototype.CLOSED=3;',
  'QuietHmrSocket.prototype.send=function(){};',
  'QuietHmrSocket.prototype.close=function(){this.readyState=3;};',
  'QuietHmrSocket.prototype.addEventListener=function(){};',
  'QuietHmrSocket.prototype.removeEventListener=function(){};',
  'QuietHmrSocket.prototype.dispatchEvent=function(){return true;};',
  'function WrappedWS(url,protocols){',
  'if(isDevTransportUrl(url)){return new QuietHmrSocket(url);}',
  'return arguments.length===1?new NativeWS(url):new NativeWS(url,protocols);',
  '}',
  'WrappedWS.prototype=NativeWS.prototype;',
  'WrappedWS.CONNECTING=0;WrappedWS.OPEN=1;WrappedWS.CLOSING=2;WrappedWS.CLOSED=3;',
  'window.WebSocket=WrappedWS;',
  '}',
  'if(window.EventSource){',
  'var NativeES=window.EventSource;',
  'function QuietEventSource(url){',
  'this.url=String(url||"");',
  'this.readyState=1;',
  'this.withCredentials=false;',
  'this.onopen=null;',
  'this.onmessage=null;',
  'this.onerror=null;',
  '}',
  'QuietEventSource.CONNECTING=0;QuietEventSource.OPEN=1;QuietEventSource.CLOSED=2;',
  'QuietEventSource.prototype.CONNECTING=0;QuietEventSource.prototype.OPEN=1;QuietEventSource.prototype.CLOSED=2;',
  'QuietEventSource.prototype.close=function(){this.readyState=2;};',
  'QuietEventSource.prototype.addEventListener=function(){};',
  'QuietEventSource.prototype.removeEventListener=function(){};',
  'QuietEventSource.prototype.dispatchEvent=function(){return true;};',
  'function WrappedES(url,dict){',
  'if(isDevTransportUrl(url)){return new QuietEventSource(url);}',
  'return arguments.length===1?new NativeES(url):new NativeES(url,dict);',
  '}',
  'WrappedES.prototype=NativeES.prototype;',
  'WrappedES.CONNECTING=0;WrappedES.OPEN=1;WrappedES.CLOSED=2;',
  'window.EventSource=WrappedES;',
  '}',
  'if(typeof navigator!=="undefined"&&typeof navigator.sendBeacon==="function"){',
  'var NativeBeacon=navigator.sendBeacon.bind(navigator);',
  'navigator.sendBeacon=function(url,data){',
  'if(isDevTransportUrl(url)){return true;}',
  'return NativeBeacon(url,data);',
  '};',
  '}',
  'if(typeof window.fetch==="function"){',
  'var NativeFetch=window.fetch.bind(window);',
  'window.fetch=function(input,init){',
  'var rawUrl=typeof input==="string"?input:(input&&typeof input.url==="string"?input.url:String(input||""));',
  'if(!isDevTransportUrl(rawUrl)){return NativeFetch(input,init);}',
  'var body=rawUrl.indexOf("stack-frame")!==-1?"[]":"{}";',
  'return Promise.resolve(new Response(body,{status:200,headers:{"Content-Type":"application/json"}}));',
  '};',
  '}',
  '})();',
].join('');

const PRE_PAINT_THEME_SCRIPT = [
  '(function(){',
  'try{',
  'var d=document.documentElement;',
  'd.setAttribute("data-palette","tea-carbon");',
  'var s=window.localStorage.getItem("gvl_diy_contrast");',
  'if(s==="light"||s==="dark"){',
  'd.setAttribute("data-contrast",s);',
  'd.setAttribute("data-theme",s);',
  'if(s==="dark"){d.classList.add("dark");}else{d.classList.remove("dark");}',
  '}',
  '}catch(e){}',
  '})();',
].join('');

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const isDevRuntime = process.env.NODE_ENV !== 'production';

  return (
    <html
      lang="en"
      data-palette="tea-carbon"
      data-theme="dark"
      data-contrast="dark"
      className={`${syne.variable} ${notoSerifThai.variable} ${plusJakartaSans.variable} ${spaceMono.variable} dark`}
      suppressHydrationWarning
    >
      <body
        className="bg-[var(--bg-ground)] text-[var(--ink-primary)] font-sans antialiased selection:bg-[var(--accent-soft)] selection:text-[var(--accent)]"
        suppressHydrationWarning
      >
        <BrandInkFilterDefs />
        <script suppressHydrationWarning>{PRE_PAINT_THEME_SCRIPT}</script>
        {isDevRuntime ? (
          <script suppressHydrationWarning>{DEV_HMR_QUIET_SCRIPT}</script>
        ) : null}
        <BrandContextProvider initialBrand="gvl">
          {children}
        </BrandContextProvider>
      </body>
    </html>
  );
}
