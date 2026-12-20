// Dijalankan SETELAH `npx cap add android` + `npx cap sync android`.
// Hanya mengatur hal native: landscape, fullscreen, nama, ikon, splash.
const fs = require('fs');
const path = require('path');

const root = __dirname;
const main = path.join(root, 'android', 'app', 'src', 'main');
const res = path.join(main, 'res');
const fail = (m) => { console.error('ERROR: ' + m); process.exit(1); };
const walk = (d, cb) => {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    e.isDirectory() ? walk(p, cb) : cb(p);
  }
};
const write = (p, c) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, c); };
const APP_ID = 'com.ambatukam.thetank';

if (!fs.existsSync(main)) fail('Folder android/ belum ada (jalankan npx cap add android dulu)');

// 1) AndroidManifest: landscape + hardware acceleration (WebGL)
const mf = path.join(main, 'AndroidManifest.xml');
let m = fs.readFileSync(mf, 'utf8');
if (!m.includes('<activity')) fail('Tag <activity> tidak ada di AndroidManifest.xml');
m = m.replace(/\s+android:screenOrientation="[^"]*"/g, '')
     .replace(/\s+android:hardwareAccelerated="[^"]*"/g, '');
m = m.replace('<activity', '<activity\n            android:screenOrientation="sensorLandscape"\n            android:hardwareAccelerated="true"');
fs.writeFileSync(mf, m);

// 2) Nama aplikasi
write(path.join(res, 'values', 'strings.xml'),
`<?xml version='1.0' encoding='utf-8'?>
<resources>
    <string name="app_name">THE TANK AMBATUKAM</string>
    <string name="title_activity_main">THE TANK AMBATUKAM</string>
    <string name="package_name">${APP_ID}</string>
    <string name="custom_url_scheme">${APP_ID}</string>
</resources>
`);

// 3) MainActivity: fullscreen imersif, layar tetap menyala, area poni/notch dipakai
let mainActivity = null;
walk(path.join(main, 'java'), (p) => { if (p.endsWith('MainActivity.java')) mainActivity = p; });
if (!mainActivity) fail('MainActivity.java tidak ditemukan');
if (!fs.readFileSync(mainActivity, 'utf8').includes('package ' + APP_ID + ';')) fail('Package MainActivity tidak cocok dengan ' + APP_ID);
fs.writeFileSync(mainActivity,
`package ${APP_ID};

import android.os.Build;
import android.os.Bundle;
import android.view.WindowManager;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= 28) {
            getWindow().getAttributes().layoutInDisplayCutoutMode =
                WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        }
        enterImmersive();
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) enterImmersive();
    }

    private void enterImmersive() {
        WindowInsetsControllerCompat c =
            WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        c.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        c.hide(WindowInsetsCompat.Type.systemBars());
    }
}
`);

// 4) Ikon launcher dari logo (hapus ikon bawaan Capacitor, pasang ikon game)
walk(res, (p) => {
  const dir = path.basename(path.dirname(p));
  if (/^ic_launcher/.test(path.basename(p)) && /^(mipmap|drawable)/.test(dir)) fs.rmSync(p);
});
fs.rmSync(path.join(res, 'values', 'ic_launcher_background.xml'), { force: true });
const iconSrc = path.join(root, 'resources', 'android');
for (const d of fs.readdirSync(iconSrc)) {
  if (!d.startsWith('mipmap-')) continue;
  for (const f of fs.readdirSync(path.join(iconSrc, d))) {
    write(path.join(res, d, f), fs.readFileSync(path.join(iconSrc, d, f)));
  }
}
write(path.join(res, 'values', 'ic_launcher_background.xml'),
`<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">#000000</color>
</resources>
`);
const adaptive =
`<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background"/>
    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
</adaptive-icon>
`;
write(path.join(res, 'mipmap-anydpi-v26', 'ic_launcher.xml'), adaptive);
write(path.join(res, 'mipmap-anydpi-v26', 'ic_launcher_round.xml'), adaptive);

// 5) Splash: latar hitam + logo di tengah (tanpa logo Capacitor)
walk(res, (p) => { if (path.basename(p) === 'splash.png') fs.rmSync(p); });
write(path.join(res, 'drawable-nodpi', 'splash_logo.png'),
      fs.readFileSync(path.join(iconSrc, 'drawable-nodpi', 'splash_logo.png')));
write(path.join(res, 'drawable', 'splash.xml'),
`<?xml version="1.0" encoding="utf-8"?>
<layer-list xmlns:android="http://schemas.android.com/apk/res/android">
    <item><color android:color="#000000"/></item>
    <item><bitmap android:src="@drawable/splash_logo" android:gravity="center"/></item>
</layer-list>
`);
const styles = fs.readFileSync(path.join(res, 'values', 'styles.xml'), 'utf8');
if (!styles.includes('@drawable/splash')) console.warn('PERINGATAN: styles.xml tidak memakai @drawable/splash; splash bawaan sistem dipakai.');

console.log('OK: Android dipatch (landscape, fullscreen, nama, ikon, splash).');
