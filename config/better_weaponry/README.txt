Better Weaponry: weapon settings
================================

This folder changes the stats of the Better Weaponry weapons for all your worlds. Your files only contain what you change: everything else keeps the mod's default values, even after an update.

What is in this folder:
  weapons/          one file per weapon type: add the fields you want to change.
  rules.json        global rules (dual wielding...).
  defaults/         the mod's default values, rewritten at every launch. Read them and copy fields from them, but do not edit them.
  *.schema.json     used by code editors such as VS Code: autocompletion, help when hovering a field, errors underlined.
  README.txt        this file, rewritten at every launch in the game's language.

Example: to make the katana faster, open weapons/katana.json and write:
  {
    "$schema": "../weapon.schema.json",
    "attack_speed": 1.8
  }
Then type /reload in game, or reopen the world. Only the fields you write change.

Order of priority, the last one wins:
  1. the mod's default values;
  2. this folder (all worlds);
  3. the data packs of a world (<world>/datapacks), for settings specific to that world.
     Path inside a data pack: data/better_weaponry/better_weaponry/weapons/<weapon>.json (and .../rules.json).
  4. the data pack written by the in-game editor (/betterweaponry) for "this world": <world>/datapacks/better_weaponry_editor.

If a value is invalid (wrong type, out of range), it is ignored and the previous value is kept. Errors are shown in the chat to operators and to the host of a single-player game, and written to logs/latest.log. Comments starting with // are allowed, and so are keys starting with _ (for example "_note").

Weapon files:
  broadsword.json   Broadswords
  spear.json        Spears
  dagger.json       Daggers
  scythe.json       Scythes
  rapier.json       Rapiers
  sickle.json       Sickles
  katana.json       Katanas
  battleaxe.json    Battleaxes
  glaive.json       Glaives
  hammer.json       Hammers
  claymore.json     Claymores
  chakram.json      Chakrams
  sai.json          Sais

Fields of a weapon file (all optional):
  format_version — Format version
      Version of the file format. Leave it at 1.
      Range: 1 to 1 · Default: 1

  two_handed — Two handed
      true: while the weapon is in the main hand, the off hand is hidden and cannot be used, and the weapon cannot be dual wielded.
      Default: false

  dual_wielded — Dual wielded
      true: this weapon can be used with another dual-wielded weapon in the other hand (hits alternate between the hands, and attacks are faster). Both weapons need this option. Ignored if the weapon is two-handed.
      Default: false

  attack_speed — Attack speed
      Attacks per second at full strength (vanilla sword: 1.6). Above 2, part of the hits on a single target are lost to its invulnerability time.
      Range: 0.1 to 20 · Default: 1.6

  attack_reach — Attack reach
      How far away you can hit entities, in blocks (vanilla: 3).
      Range: 0.5 to 64 · Default: 3

  base_damage — Base damage
      Damage of the wooden version, as shown on the tooltip. Each material multiplies it by its own factor (stone ×1.25, iron ×1.5, diamond ×1.75, netherite ×2, gold ×1) and rounds it to the nearest half point.
      Range: 0 to 1024 · Default: 4

  material_damage — Damage per material
      Forces the damage of some materials, for example { "golden": 6 }. Materials that are not listed use base_damage × their factor.
      Range: 0 to 1024

  armor_penetration — Armor penetration
      Percentage of the target's armor ignored by this weapon's hits (0 = armor works normally, 100 = armor is ignored). Melee hits only. Shown on the tooltip when above 0.
      Range: 0 to 100 · Default: 0

  disables_shield — Disables shields
      true: like an axe, a hit on a raised shield disables it for 5 seconds.
      Default: false

  on_hit_effects — On-hit effects
      Effects given to the target that is hit, for example slowness. List of objects: [ { "effect": "minecraft:slowness", "duration_seconds": 2 } ].
      Up to 8 entries

  on_hit_effects[].effect — Effect
      Id of the effect, for example minecraft:slowness, minecraft:weakness or minecraft:poison.
      Required · Examples: minecraft:slowness, minecraft:weakness, minecraft:poison, minecraft:wither

  on_hit_effects[].duration_seconds — Duration
      Duration of the effect, in seconds.
      Range: 0.05 to 3600 · Default: 2

  on_hit_effects[].level — Level
      Level of the effect (1 = Slowness I, 2 = Slowness II...).
      Range: 1 to 255 · Default: 1

  on_hit_effects[].chance — Chance
      Chance to give the effect on each hit, in % (100 = always).
      Range: 0 to 100 · Default: 100

  sweep — Sweep attack
      The sweep attack that also hits the enemies around the target (fully charged hit, on the ground, without sprinting).

  sweep.enabled — Enabled
      false: this weapon never makes a sweep attack (thrusting weapons).
      Default: true

  sweep.radius — Radius
      Size of the zone around the target, in blocks (vanilla sword: 1). Still limited by the attack reach.
      Range: 0 to 8 · Default: 1

  sweep.damage_ratio — Damage
      Damage of the sweep attack, in % of the weapon's damage (0 = 1 damage, like a vanilla sword without Sweeping Edge). Adds up with Sweeping Edge.
      Range: 0 to 100 · Default: 0

  ability — Right-click ability
      What a right click does with this weapon in the main hand: "parry" (hold to block part of the damage, like swords in Minecraft 1.8), "dash" (a quick leap) or "none" (the right click keeps its normal action).
      Values: none, parry, dash · Default: none

  parry — Parry
      Settings of the parry, used when ability is "parry". While right click is held, you move slowly and the hits you take from the front are reduced. Only works with the off hand empty, with a two-handed weapon, or, for a dual-wielded weapon, with another dual-wielded weapon in the off hand. A shield in the off hand is raised instead.

  parry.damage_reduction — Damage reduction
      Part of the damage blocked, in % (100 = no damage). Hits from behind, falls, fire, poison and other damage that a shield cannot block are not reduced.
      Range: 0 to 100 · Default: 50

  parry.durability_per_damage — Durability cost
      Durability lost per point of damage of the parried hit, rounded down (0.5 = half the damage of the hit; 0 = parrying never wears the weapon out). With a weapon in each hand, the wear is shared between both. A perfect parry costs nothing.
      Range: 0 to 10 · Default: 0.5

  parry.perfect_window_seconds — Perfect parry window
      At the very start of a parry, how long a hit is blocked entirely, without wearing the weapon, in seconds. 0: never.
      Range: 0 to 2 · Default: 0.25

  parry.perfect_cooldown_seconds — Delay between perfect parries
      After the window, how long before raising the guard can open a new one, in seconds. Prevents spamming the right click.
      Range: 0 to 10 · Default: 1

  parry.guard_break_seconds — Guard break duration
      How long this weapon cannot parry after being hit by an axe or a weapon that disables shields, in seconds. A perfect parry is never broken. 0: this weapon's guard never breaks.
      Range: 0 to 10 · Default: 1.5

  parry.perfect_damage_bonus — Damage bonus after a perfect parry
      After a perfect parry, extra damage on your next melee hit, in %. 0: no bonus.
      Range: 0 to 500 · Default: 20

  parry.perfect_bonus_seconds — Duration of the bonus
      How long the bonus stays available if you do not hit, in seconds.
      Range: 0.5 to 30 · Default: 3

  dash — Dash
      Settings of the dash, used when ability is "dash". A right click throws you forward, then the weapon type has a cooldown (shown on the hotbar, shared by every material). Only works with the off hand empty or holding a weapon, never while riding, gliding with an elytra or in water or lava.

  dash.distance — Distance
      Approximate length of the dash on flat ground, in blocks. Farther on ice or in mid-air.
      Range: 0.5 to 16 · Default: 4

  dash.cooldown_seconds — Cooldown
      Time before the next dash, in seconds. Shared by every material of this weapon type.
      Range: 0.1 to 60 · Default: 2

  dash.direction — Direction
      "look": where you are looking (lunge). "input": where you are moving with the movement keys, for example sideways to dodge; forward if no key is held.
      Values: look, input · Default: look

  dash.allow_airborne — Dash in mid-air
      true: the dash also works while jumping or falling. false: you must be on the ground.
      Default: false

  dash.hunger_cost — Hunger cost
      Food used by each dash, in food points (1 = half a drumstick; a sprint jump uses about 0.05). Above 0, the dash is impossible when the hunger bar is at 3 drumsticks or less, like sprinting.
      Range: 0 to 20 · Default: 0.1

  combo — Combo
      A series of hits that repeats, with special hits. Each hit that lands moves the combo forward; a swing that hits nothing does not count. Special hits are always made with the main-hand weapon. On a dual-wielded weapon, the combo only exists with the same weapon type in the other hand.

  combo.enabled — Enabled
      true: this weapon has a combo.
      Default: false

  combo.reset_after_seconds — Reset after
      The combo starts over after this many seconds without landing a hit. Switching weapons also resets it.
      Range: 0.5 to 10 · Default: 2

  combo.min_charge — Minimum charge
      A hit charged below this percentage (attack indicator under the crosshair) resets the combo, so spamming clicks does not work. 0 = every hit counts.
      Range: 0 to 100 · Default: 90

  combo.steps — Hits
      The hits of the combo, in order; after the last one, it starts over. {} = normal hit. Example: [ {}, {}, { "radius": 3.5, "angle": 360 } ] = the 3rd hit strikes all around.
      Up to 8 entries

  combo.steps[].both_hands — Both weapons
      true: if the off hand holds the same weapon type, this hit strikes with both weapons at once: both arms swing, damage = average of the two weapons, effects and wear of both weapons.
      Default: false

  combo.steps[].radius — Area radius
      0 = normal hit on the target. Above 0, the hit also strikes every enemy within this distance, in blocks, and replaces the sweep attack.
      Range: 0 to 8 · Default: 0

  combo.steps[].angle — Area angle
      Width of the area in front of you, in degrees (90 = narrow cone, 180 = half circle, 360 = all around). Only used with a radius.
      Range: 10 to 360 · Default: 360

  combo.steps[].damage_multiplier — Damage multiplier
      Damage of this hit × this value (1 = normal, 1.5 = 50% more).
      Range: 0 to 10 · Default: 1

  combo.steps[].knockback — Extra knockback
      Extra knockback of this hit, in levels of the Knockback enchantment (1 = like Knockback I).
      Range: 0 to 5 · Default: 0

  combo.steps[].cooldown_multiplier — Cooldown multiplier
      Cooldown of the next hit × this value (1.6 = 60% longer): a strong finisher takes time to recover from.
      Range: 0.1 to 5 · Default: 1

  items — Also applies to
      Other items that behave like this weapon, separated by commas: item ids, or tags starting with #. They get its parry or dash, combo, effects, sweep, armor penetration, two-handed and dual wield settings, but keep their own damage, speed and reach. The mod's own weapons are never changed.
      Examples: minecraft:diamond_sword, #minecraft:axes

Fields of rules.json (all optional):
  format_version — Format version
      Version of the file format. Leave it at 1.
      Range: 1 to 1 · Default: 1

  combat_changes_enabled — Combat changes (all)
      false: back to vanilla combat. Turns off every system below at once (reach, sweep, armor penetration, on-hit effects, two-handed, dual wield, parry, dash, combos). The weapons stay in the game with their own damage and attack speed.
      Default: true

  dual_wield_speed_multiplier — Dual wield speed multiplier
      Attack speed multiplier while holding a weapon in each hand (1.5 = 50% faster).
      Range: 1 to 5 · Default: 1.5

  dual_wield_invulnerability_seconds — Protection after a dual-wield hit
      How long a target ignores new hits after a hit made while holding a weapon in each hand, in seconds (vanilla: 0.5). Lower values let fast weapons such as daggers land every hit.
      Range: 0 to 1 · Default: 0.25

  reach_enabled — Weapon reach
      false: every weapon has the normal reach of a player (attack_reach is ignored).
      Default: true

  sweep_enabled — Weapon sweep settings
      false: weapons sweep exactly like a vanilla sword (the sweep object is ignored).
      Default: true

  armor_penetration_enabled — Armor penetration
      false: no weapon ignores armor, whatever its file says.
      Default: true

  on_hit_effects_enabled — On-hit effects
      false: weapons never give effects to their target (on_hit_effects is ignored).
      Default: true

  shield_disabling_enabled — Weapons disable shields
      false: the mod's weapons no longer disable raised shields (disables_shield is ignored).
      Default: true

  two_handed_enabled — Two-handed weapons
      false: no weapon locks the off hand (two_handed is ignored).
      Default: true

  dual_wield_enabled — Dual wield
      false: holding a weapon in each hand gives nothing: only the main hand attacks.
      Default: true

  parry_enabled — Parry enabled
      false: no weapon can parry, whatever its file says (the right click keeps its normal action). Also turns off perfect parries and guard breaks.
      Default: true

  perfect_parry_enabled — Perfect parry
      false: a hit taken at the very start of a parry is only reduced like any other.
      Default: true

  guard_break_enabled — Guard break
      false: axes and weapons that disable shields no longer interrupt a parry.
      Default: true

  dash_enabled — Dash enabled
      false: no weapon can dash, whatever its file says (the right click keeps its normal action).
      Default: true

  combos_enabled — Combos enabled
      false: no weapon has a combo, whatever its file says.
      Default: true

  balance_abilities — Count abilities in the balance
      true: weapons with abilities (parry, dash, area combo, on-hit effects, shield disabling, armor penetration) deal slightly less damage, 12% less at most. false: damage only follows raw damage per second.
      Default: false

  pvp_max_hit_percent — PvP hit limit
      Most damage a single melee hit can deal to another player, after armor, in % of their maximum health. 100: no limit.
      Range: 1 to 100 · Default: 60

Fields of gear.json (shields, loot):
  format_version — Format version
      Version of the file format. Leave it at 1.
      Range: 1 to 1 · Default: 1

  shield_perfect_window_seconds — Shield perfect parry window
      Once the shield is up, how long a hit counts as a perfect parry, in seconds. 0: never.
      Range: 0 to 2 · Default: 0.25

  shield_perfect_cooldown_seconds — Delay between shield perfect parries
      After the window, how long before raising the shield can open a new one, in seconds.
      Range: 0 to 10 · Default: 1

  shield_perfect_damage_bonus — Damage bonus after a shield perfect parry
      Extra damage on your next melee hit after a perfect parry with a shield, in %. 0: no bonus.
      Range: 0 to 500 · Default: 20

  shield_perfect_bonus_seconds — Duration of the shield bonus
      How long this bonus stays available if you do not hit, in seconds.
      Range: 0.5 to 30 · Default: 3

  shield_perfect_knockback — Shield perfect parry knockback
      How far a perfect parry with a shield pushes back a melee attacker. 0: no push.
      Range: 0 to 5 · Default: 0.4

  reflect_arrows — Perfect parries reflect arrows
      true: an arrow stopped by a perfect parry with a shield flies back to its shooter.
      Default: true

  replace_vanilla_gear — Replace vanilla gear in loot and trades
      true: loot and villagers give the mod's versions instead of the vanilla item.
      Default: true

  loot_upgrade_chance — Loot material upgrade chance
      In loot, starting from wood, chance in % of moving up to the next material (gold, stone, iron, diamond, netherite). Rolled again at each step.
      Range: 0 to 100 · Default: 20

  enchanted_book_chance — Enchanted book chance in chests
      Chance in % for a chest of the Nether or the End to hold a book with one of the mod's enchantments.
      Range: 0 to 100 · Default: 20

  reflective_cooldown_seconds — Reflective cooldown
      After Reflective sends damage back, how long the weapon or shield is on cooldown, in seconds. 0: none.
      Range: 0 to 60 · Default: 5

  projectile_speed_multipliers — Projectile speed by material
      Multiplier of the projectile speed of bows and crossbows, by material id, e.g. {"iron": 1.2}. Arrow damage depends on this speed: 1 is the vanilla bow, the stone one. Materials not listed use their damage multiplier minus 0.34.
      Range: 0.1 to 5

  projectile_speed_cap — Maximum projectile speed
      Highest speed multiplier, whatever the material. Arrow damage depends on speed: this keeps very strong modded materials under control.
      Range: 0.1 to 5 · Default: 2

  golden_draw_time — Gold draw time
      Draw or load time of golden bows and crossbows compared to vanilla. 0.5: twice as fast.
      Range: 0.1 to 1 · Default: 0.5

  shurikens — Shurikens
      Settings of the shurikens. Each throw uses 1 durability, picking the shuriken up gives it back. The material changes the speed, like for bows.

  shurikens.throw_speed — Throw speed
      Speed of a stone shuriken. A fully drawn arrow flies at 3. Damage depends on speed.
      Range: 0.1 to 5 · Default: 2

  shurikens.base_damage — Base damage
      Multiplied by the speed on impact, then rounded up. An arrow has 2.
      Range: 0 to 20 · Default: 1.5

  shurikens.cooldown_seconds — Delay between throws
      Time before you can throw this shuriken again, in seconds.
      Range: 0 to 10 · Default: 0.6

  mobs — Mobs
      Weapons and behavior of mobs. No more mobs are armed than in vanilla: only a mob that would get a vanilla weapon or tool can get a weapon of the mod instead.

  mobs.upgrade_chance — Better material chance
      Chance in % of moving up to the next material, rolled again at each step and 1.5 times higher on Hard. Limited to iron in the Overworld, diamond in the Nether and the End, one step more on Hard (not in the End).
      Range: 0 to 100 · Default: 9.5

  mobs.modded_weapon_chance — Mod weapon chance
      Chance in % that a vanilla weapon or tool held by a hostile mob becomes a weapon of the mod. 0: mobs keep their vanilla weapons.
      Range: 0 to 100 · Default: 50

  mobs.dual_wield_chance — Dual wield chance
      Among mobs that get a weapon of the mod, chance in % of having one in each hand. The off-hand weapon is never dropped.
      Range: 0 to 100 · Default: 5

  mobs.ninja_skeleton_chance — Ninja skeleton chance
      Chance in % that a skeleton throws shurikens instead of shooting a bow.
      Range: 0 to 100 · Default: 5

  mobs.captain_shield — Shields on captains
      true: patrol and raid captains carry a shield of the mod in their off hand. It is never dropped.
      Default: true

  mobs.guard_chance — Guard chance
      Each second near its target, chance in % that a mob with a shield or a parrying weapon raises its guard. An axe breaks it.
      Range: 0 to 100 · Default: 25

