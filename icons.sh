set -e
R=android/app/src/main/res
[ -d $R ] || exit 0
rm -rf $R/mipmap-anydpi-v26
for d in $R/mipmap-*dpi; do
  for n in ic_launcher ic_launcher_round; do cp icon.png $d/$n.png; done
done
# Android 8+: full-bleed adaptive icon, so the launcher adds no white border
mkdir -p $R/mipmap-anydpi-v26 $R/mipmap-xxxhdpi
cp icon-adaptive.png $R/mipmap-xxxhdpi/ic_launcher_art.png
for n in ic_launcher ic_launcher_round; do
cat > $R/mipmap-anydpi-v26/$n.xml <<'XML'
<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@mipmap/ic_launcher_art"/>
    <foreground android:drawable="@android:color/transparent"/>
</adaptive-icon>
XML
done
# Android startup screen: plain colour matching the landing screen, no icon
sed -i 's|<item name="android:background">@drawable/splash</item>|<item name="android:background">#0D1122</item><item name="windowSplashScreenBackground">#0D1122</item><item name="windowSplashScreenAnimatedIcon">@android:color/transparent</item>|' $R/values/styles.xml
grep -q windowSplashScreenAnimatedIcon $R/values/styles.xml
echo "Custom icon applied"
