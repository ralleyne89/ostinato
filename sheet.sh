cd /home/claude/ostinato/refs; m=$1; shift; i=""; f=""; n=0; for u in "$@"; do i="$i -i $m$u.jpg"; n=$((n+1)); done
if [ $m = d ]; then s=800:-1; c=2; else s=390:-1; c=5; fi
ffmpeg -v error -y $i -filter_complex "$(for k in $(seq 0 $((n-1))); do printf "[$k]scale=$s[a$k];"; done)$(for k in $(seq 0 $((n-1))); do printf "[a$k]"; done)xstack=inputs=$n:layout=$(python3 -c "
n=$n;c=$c
print('|'.join(('+'.join(['w0']*(i%c)) or '0')+'_'+('+'.join(['h0']*(i//c)) or '0') for i in range(n)))"):fill=black" -q:v 4 sheet_$m.jpg
