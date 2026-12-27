// Which recordings the game uses, under short names of its own
const u1 = (name, clip, o) => ({ name, pack: 'u1', clip, ...o }), u2 = (name, clip, o) => ({ name, pack: 'u2', clip, ...o }), k = (name, pack, clip, o) => ({ name, pack, clip, ...o }), loop = { loop: 1 };
export const LIST = [
  // on foot
  u1('idle', 'Idle_Loop', loop), u1('walk', 'Walk_Loop', loop), u1('jog', 'Jog_Fwd_Loop', loop), u1('sprint', 'Sprint_Loop', loop), u1('sneak', 'Crouch_Fwd_Loop', loop), u1('crouch', 'Crouch_Idle_Loop', loop), u1('push', 'Push_Loop', loop),
  u1('roll', 'Roll_RM'), u1('jumpUp', 'Jump_Start'), u1('jumpAir', 'Jump_Loop', loop), u1('jumpLand', 'Jump_Land'), u2('ninjaUp', 'NinjaJump_Start'), u2('ninjaAir', 'NinjaJump_Idle_Loop', loop), u2('ninjaLand', 'NinjaJump_Land'), u2('climbUp', 'ClimbUp_1m_RM'), u2('slideIn', 'Slide_Start'), u2('slide', 'Slide_Loop', loop), u2('slideOut', 'Slide_Exit'),
  // fighting
  u2('cutA', 'Sword_Regular_A'), u2('cutAend', 'Sword_Regular_A_Rec'), u2('cutB', 'Sword_Regular_B'), u2('cutBend', 'Sword_Regular_B_Rec'), u2('cutC', 'Sword_Regular_C'), u2('combo', 'Sword_Regular_Combo'), u2('dash', 'Sword_Dash_RM'), u2('bash', 'Shield_Dash_RM'), u2('shove', 'Shield_OneShot'), u2('parry', 'Sword_Block'), u2('hurl', 'OverhandThrow'), u2('hook', 'Melee_Hook'), u1('swing', 'Sword_Attack_RM'), u1('ready', 'Sword_Idle', loop), u1('punch', 'Punch_Cross'), u2('guard', 'Idle_Shield_Loop', loop), u2('guardOpen', 'Idle_Shield_Break'), u2('chop', 'TreeChopping_Loop', loop),
  k('stab2', 'kmelee', 'Melee_2H_Attack_Stab'), k('chop2', 'kmelee', 'Melee_2H_Attack_Chop'), k('slice2', 'kmelee', 'Melee_2H_Attack_Slice'), k('spin2', 'kmelee', 'Melee_2H_Attack_Spin'), k('ready2', 'kmelee', 'Melee_2H_Idle', loop), k('stab1', 'kmelee', 'Melee_1H_Attack_Stab'), k('jumpChop', 'kmelee', 'Melee_1H_Attack_Jump_Chop'), k('kick', 'kmelee', 'Melee_Unarmed_Attack_Kick'), k('blockHit', 'kmelee', 'Melee_Block_Hit'), k('throw', 'kgeneral', 'Throw'), k('dodgeL', 'kmove', 'Dodge_Left'), k('dodgeR', 'kmove', 'Dodge_Right'), k('dodgeB', 'kmove', 'Dodge_Backward'),
  // being hit
  u2('knock', 'Hit_Knockback_RM'), u1('hitChest', 'Hit_Chest'), u1('hitHead', 'Hit_Head'), u1('fall', 'Death01'), k('fallA', 'kgeneral', 'Death_A'), k('fallB', 'kgeneral', 'Death_B'), k('hitB', 'kgeneral', 'Hit_B'),
  // the big ones
  k('bigReady', 'lmelee', 'Melee_2H_Idle', loop), k('bigSwing', 'lmelee', 'Melee_2H_Attack'), k('bigSlam', 'lmelee', 'Melee_2H_Slam'), k('bigSmash', 'lmelee', 'Melee_Unarmed_Smash'), k('bigKick', 'lmelee', 'Melee_Unarmed_Kick'), k('bigHit', 'lgeneral', 'Hit_A'), k('bigFall', 'lgeneral', 'Death_A'), k('bigWalk', 'lbasic', 'Walking_A', loop), k('bigFlex', 'lsim', 'Flexing'),
  // life
  u1('kneel', 'Fixing_Kneeling'), u1('use', 'Interact'), u1('sit', 'Sitting_Idle_Loop', loop), u1('talk', 'Idle_Talking_Loop', loop), u1('dance', 'Dance_Loop', loop), u2('armsFolded', 'Idle_FoldArms_Loop', loop), u2('open', 'Chest_Open'), u2('getUp', 'LayToIdle'), u2('call', 'Idle_Rail_Call'), k('cheer', 'ksim', 'Cheering', loop), k('look', 'kgeneral', 'Idle_B', loop), k('hammer', 'ktools', 'Hammering', loop),
];
