# 使い方: cutmon.sh id tier mat1,mat2,...,mat7
cd /home/claude/hunt-game
id=$1; t=$2; IFS=, read -ra M <<< "$3"
mkdir -p /tmp/cm_$id assets/armor/b$t assets/armor/g$t assets/armor/k$t assets/armor/f$t
python3 tools/cut_blobs.py tools/cuts/${id}_C.png /tmp/cm_$id -,torso@260,cape@260,waist@260,upper@260,fore@260,thigh@260,shin@260,${M[0]}@176,${M[1]}@176,${M[2]}@176,${M[3]}@176,${M[4]}@176,${M[5]}@176,${M[6]}@176 > /tmp/cm_$id.log 2>&1; head -1 /tmp/cm_$id.log
cp /tmp/cm_$id/torso.png /tmp/cm_$id/cape.png assets/armor/b$t/; cp /tmp/cm_$id/upper.png /tmp/cm_$id/fore.png assets/armor/g$t/; cp /tmp/cm_$id/waist.png assets/armor/k$t/; cp /tmp/cm_$id/thigh.png /tmp/cm_$id/shin.png assets/armor/f$t/
for m in "${M[@]}"; do cp /tmp/cm_$id/$m.png assets/items/; done
python3 tools/cut_blobs.py tools/cuts/${id}_D.png assets/gear gs$t,db$t,kt$t,ax$t,mg$t,bw$t,rp$t,sp$t 450 > /tmp/cmd_$id.log 2>&1; head -1 /tmp/cmd_$id.log
