"""Original non-vocal UI, movement and combat cues. Never overwrite existing audio."""
import math, random, subprocess, array
from pathlib import Path

# Pitch contours (Hz), duration per note (ms), percussion mix.
cues = {
 'ui/click':([780,1040],42,.04),'ui/hover':([620],60,.01),
 'ui/select':([660,990,1320],70,.01),'ui/back':([554,370],80,.03),
 'ui/unlock':([494,622,740,988],122,.01),'ui/error':([220,165],100,.08),
 'combat/punch':([158,79],58,.57),'combat/kick':([236,118,59],65,.45),
 'combat/block':([988,415,294],50,.32),'combat/dodge':([390,590,280],78,.7),
 'combat/special':([165,330,494,659],94,.2),
 'movement/jump':([262,392,523],66,.12),'movement/dash':([470,245],85,.76),
 'movement/land':([119,63],76,.61),
 'battle/taunt':([294,415,392],121,.03),'battle/smirk':([415,622],95,.09),
 'battle/encourage':([330,392,494],112,.04),'battle/ko':([196,147,98,49],139,.21),
 'battle/victory':([392,494,587,784,988],154,.015),'battle/defeat':([330,311,247,165],168,.025),
 'transform/transform':([196,294,392,494,587,784],102,.18),
 'transform/fusion':([165,247,330,494,659,988,1318],125,.12),
 'mission/start':([294,370,440,587],143,.05),'mission/complete':([440,554,659,880,1109],188,.02)
}
rate = 44100
for key,(notes,ms,mix) in cues.items():
    out=Path(__file__).resolve().parents[1]/'public/sounds'/(key+'.mp3')
    if out.exists(): continue
    out.parent.mkdir(parents=True, exist_ok=True)
    rng=random.Random(key)
    pcm=array.array('h')
    n=int(ms*rate/1000)
    for freq in notes:
        phase=noise=0
        for i in range(n):
            t=i/n
            phase+=math.tau*freq*(1+mix*(1-t)**4)/rate
            noise=.7*noise+.3*rng.uniform(-1,1)
            tone=math.sin(phase)+.2*math.sin(phase*2.002)
            env=min(1,i/90)*(1-t)**1.6
            pcm.append(int(16500*env*((1-mix)*tone+mix*noise)))
    subprocess.run(['ffmpeg','-v','error','-n','-f','s16le','-ar',str(rate),'-ac','1','-i','-',
                    '-codec:a','libmp3lame','-b:a','112k',str(out)],input=pcm.tobytes(),check=True)
