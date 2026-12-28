set -e
R=android/app/src/main/res
[ -d $R ] || exit 0
rm -rf $R/mipmap-anydpi-v26
for d in $R/mipmap-*dpi; do
  for n in ic_launcher ic_launcher_round; do convert icon.png -resize 192x192 $d/$n.png; done
done
echo "Custom icon applied"
