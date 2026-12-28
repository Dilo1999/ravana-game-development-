"""In-place action library, shared between the five editable character rigs."""
from math import sin, cos, pi, tau, radians
from mathutils import Quaternion, Vector
import bpy

CLIPS={
 'abhaya':'Idle Walk Run Jump Fall Land TurnLeft TurnRight Talk Bow SwordDraw SwordAttack Block Dodge',
 'ravana':'ThroneIdle SeatedTalk StandUp Idle Walk Talk RoyalGesture PresentMap SitDown',
 'kalanethra':'Idle Walk Talk RoyalSalute CrossedArms SuspiciousLook SwordDraw SwordAttack',
 'royal_guard':'Idle GuardIdle Walk Talk BlockPath AllowEntry Salute',
 'royal_messenger':'Idle Walk Run Talk KnockDoor PresentScroll Gesture',
}
LENGTH={
 'Idle':3.2,'Walk':.82,'Run':.59,'Jump':.36,'Fall':.46,'Land':.36,
 'TurnLeft':.55,'TurnRight':.55,'Talk':2.6,'Bow':1.35,'SwordDraw':1.02,'SwordAttack':.76,
 'Block':.65,'Dodge':.64,'ThroneIdle':3.4,'SeatedTalk':2.6,'StandUp':1.4,
 'RoyalGesture':1.45,'PresentMap':1.5,'SitDown':1.4,'RoyalSalute':1.16,
 'CrossedArms':1.5,'SuspiciousLook':1.75,'GuardIdle':3.15,'BlockPath':.73,
 'AllowEntry':1.24,'Salute':1.14,'KnockDoor':1.2,'PresentScroll':1.28,'Gesture':1.32,
}
BODY=['Pelvis','Spine','Chest','Neck','Head']
LIMBS=[f'{name}.{s}' for s in ('L','R') for name in [
    'Clavicle','UpperArm','Forearm','Hand','Thigh','Shin','Foot','Toe'
]]
FINGERS=[f'{name}{i}.{s}' for s in ('L','R') for name in ['Thumb','Index','Middle','Ring','Little'] for i in range(1,4)]
AXES=[Vector((1,0,0)),Vector((0,1,0)),Vector((0,0,1))]


def ease(a,b,t):
    u=max(0,min(1,(t-a)/(b-a)))
    return u*u*(3-2*u)


def motion(clip,t,role):
    phase=t*tau
    pose={}
    pelvis=[0,0,0]
    def r(b,x=0,y=0,z=0):
        before=pose.get(b,(0,0,0))
        pose[b]=(before[0]+x,before[1]+y,before[2]+z)
    def hand(side,shoulder,elbow,spread=0,roll=0):
        sign=1 if side=='L' else -1
        r('UpperArm.'+side,shoulder,-sign*spread,roll)
        r('Forearm.'+side,elbow,sign*spread*.24)
    pulse=ease(.02,.32,t)*(1-ease(.69,.99,t))
    breath=sin(phase)
    r('Chest',breath*.9,0,-sin(phase+.4)*.45)
    r('Head',1.4*sin(phase+.4),.65*sin(phase),sin(phase+.2)*1.35)
    seated=0
    if clip in ('ThroneIdle','SeatedTalk','PresentMap','RoyalGesture'):
        seated=1
    if clip=='StandUp':
        seated=1-ease(.08,.88,t)
    if clip=='SitDown':
        seated=ease(.05,.91,t)
    if seated:
        # The throne has a deep seat. Knees must clear its carved front apron.
        pelvis=[0,.295*seated,-.195*seated]
        for s in ('L','R'):
            sign=1 if s=='L' else -1
            r('Thigh.'+s,83*seated,sign*7*seated)
            r('Shin.'+s,-82*seated)
            r('Foot.'+s,-2*seated)
            hand(s,35*seated,25*seated,8*seated)
        r('Spine',3*seated)
    else:
        for s in ('L','R'):
            hand(s,3,11)
    if clip in ('Walk','Run'):
        running=clip=='Run'
        pelvis[2]=(-.041 if running else -.020)+(.031 if running else .016)*cos(phase*2)
        r('Spine',-9 if running else -3,0,4*sin(phase))
        r('Chest',-5 if running else -1,0,-8*sin(phase))
        r('Pelvis',0,2*cos(phase),-4*sin(phase))
        for i,s in enumerate(('L','R')):
            p=phase+i*pi
            stride=sin(p)
            swing=max(0,cos(p))
            r('Thigh.'+s,(42 if running else 31)*stride + (5 if running else 2))
            r('Shin.'+s,-(70 if running else 46)*swing**2)
            r('Foot.'+s,-13*stride+29*swing)
            r('Toe.'+s,14*max(0,-cos(p)))
            hand(s,-stride*(35 if running else 24), 31 if running else 4)
            if role=='royal_guard' and s=='R':
                hand(s,stride*22,0)
    if clip in ['Jump','Fall','Land','Dodge']:
        if clip=='Jump':
            load=ease(0,.20,t)
            tuck=ease(.30,.84,t)
            pelvis[2]=-.045*load+.036*tuck
            r('Spine',-12*load+8*tuck)
            for i,s in enumerate(('L','R')):
                r('Thigh.'+s,18*load+(25-12*i)*tuck)
                r('Shin.'+s,-30*load-(27+5*i)*tuck)
                hand(s,33*load+26*tuck,11)
        elif clip=='Fall':
            pelvis[2]=-.035
            r('Spine',-6)
            for i,s in enumerate(('L','R')):
                r('Thigh.'+s,12+i*7+2*breath)
                r('Shin.'+s,-21-i*8)
                hand(s,13,12,26)
        else:
            sink=sin(pi*t)
            pelvis[2]=-.086*sink
            r('Spine',-22*sink,(9*sink if clip=='Dodge' else 0))
            for s in ('L','R'):
                r('Thigh.'+s,31*sink)
                r('Shin.'+s,-51*sink)
                r('Foot.'+s,16*sink)
                hand(s,16*sink,17*sink,13*sink)
    if clip in ('TurnLeft','TurnRight'):
        # Heading is supplied by the game. The action steps under the turn.
        sign=1 if clip=='TurnLeft' else -1
        r('Chest',0,3*pulse,15*sign*pulse)
        r('Head',0,0,9*sign*pulse)
        r('Thigh.'+('L' if sign>0 else 'R'),18*pulse,4*sign*pulse)
        r('Shin.'+('L' if sign>0 else 'R'),-23*pulse)
        pelvis[2]=-.023*pulse
    if clip in ('Talk','SeatedTalk'):
        lift=.55+.45*sin(phase-.70)
        r('Head',3*sin(phase*2),1.8*sin(phase),2.4*sin(phase+.5))
        hand('R',(12 if seated else 27)*lift,15*lift,3*lift,5*lift)
        hand('L',5*max(0,sin(phase*2)),8*lift)
    if clip=='Bow':
        r('Spine',-27*pulse)
        r('Chest',-18*pulse)
        r('Neck',-9*pulse)
        r('Head',-12*pulse)
        pelvis[2]=-.039*pulse
        hand('L',25*pulse,62*pulse,0,-8*pulse)
        hand('R',20*pulse,44*pulse,0,10*pulse)
    if clip in ('Salute','RoyalSalute'):
        hand('R',38*pulse,81*pulse,0,-33*pulse)
        r('Head',-8*pulse,0,3*pulse)
    if clip=='CrossedArms':
        for s,sign in [('L',1),('R',-1)]:
            hand(s,27*pulse,88*pulse,-5*pulse,sign*38*pulse)
    if clip=='SuspiciousLook':
        r('Head',-8*pulse,7*pulse,-22*pulse)
        r('Chest',-5*pulse,0,-9*pulse)
    if clip=='GuardIdle':
        # Spear remains upright and the shield hand stays relaxed.
        r('Chest',breath*.45,0,breath*.6)
        hand('R',-3,-11)
    if clip=='BlockPath':
        hand('L',40*pulse,38*pulse,8*pulse)
        r('Chest',-7*pulse,0,9*pulse)
    if clip=='AllowEntry':
        hand('L',38*pulse,22*pulse,38*pulse,-14*pulse)
        r('Head',-7*pulse,0,12*pulse)
    if clip in ('RoyalGesture','Gesture'):
        hand('R',37*pulse,29*pulse,14*pulse,13*pulse)
    if clip=='PresentMap':
        hold=ease(0,.48,t)
        # Left palm turns up and moves out from the seated hip.
        hand('L',0,-14*hold,-5*hold,-12*hold)
        hand('R',4*hold,10*hold,-6*hold,8*hold)
        r('Hand.L',-10*hold,5*hold,17*hold)
        r('Chest',-6*hold)
        r('Head',-6*hold)
    if clip=='PresentScroll':
        hold=ease(0,.38,t)
        hand('R',51*hold,32*hold,2*hold)
    if clip=='KnockDoor':
        hand('R',54*pulse,(49+11*sin(t*tau*3))*pulse,3*pulse)
    if clip=='SwordDraw':
        hand('R',22*pulse,62*pulse,0,-32*pulse)
        r('Chest',-8*pulse,0,-21*pulse)
    if clip=='SwordAttack':
        reach=ease(.05,.40,t)
        sweep=ease(.40,.79,t)
        hand('R',(73*reach-54*sweep)*(1-ease(.80,1,t)),32*pulse,12*pulse,35*(reach-sweep))
        r('Chest',-9*pulse,0,46*(reach-sweep))
    if clip=='Block':
        hand('L',38*pulse,57*pulse,4*pulse)
        hand('R',23*pulse,52*pulse)
        r('Chest',-10*pulse)
    if role=='royal_guard' and clip in ['Idle','Talk','GuardIdle']:
        pose['UpperArm.R']=(0,0,0)
        pose['Forearm.R']=(0,0,0)
    return pose,pelvis


def actions(character):
    rig=character.rig
    animation=rig.animation_data_create()
    rest={b.name:b.matrix_local.to_quaternion() for b in rig.data.bones}
    names=CLIPS[character.slug].split()
    for clip in names:
        action=bpy.data.actions.new(clip)
        action.use_fake_user=True
        animation.action=action
        count=round(LENGTH[clip]*30)
        keyframes=sorted(set(range(1,count+2,3))|{count+1})
        for frame in keyframes:
            t=(frame-1)/count
            pose,location=motion(clip,t,character.slug)
            for name in BODY+LIMBS:
                bone=rig.pose.bones[name]
                rotation=Quaternion()
                for axis,angle in zip(AXES,pose.get(name,(0,0,0))):
                    rotation=Quaternion(axis,radians(angle))@rotation
                basis=rest[name]
                bone.rotation_mode='QUATERNION'
                bone.rotation_quaternion=basis.inverted()@rotation@basis
                bone.keyframe_insert('rotation_quaternion',frame=frame,group=name)
            hips=rig.pose.bones['Pelvis']
            hips.location=rest['Pelvis'].inverted()@Vector(location)
            hips.keyframe_insert('location',frame=frame,group='Pelvis')
        # Fingers keep their individually articulated rest pose. Runtime or future actions can drive them.
        animation.action=None
        track=animation.nla_tracks.new()
        track.name=clip
        strip=track.strips.new(clip,1,action)
        strip.action_slot=action.slots[0]
        track.mute=True
    initial='ThroneIdle' if character.slug=='ravana' else ('GuardIdle' if character.slug=='royal_guard' else 'Idle')
    animation.nla_tracks.get(initial).mute=False
    character.scene.render.fps=30
    character.scene.frame_start=1
    character.scene.frame_end=max(round(LENGTH[clip]*30)+1 for clip in names)
    character.scene.frame_set(1)

