export const magicRoutes = {
  scorch:['Red energy explosion','Sparks explode red','Sparks flashing red'],
  ember:['Star hit','Sparks red'],
  frost:['Snow hit','Freeze circle','Snow AOE','Sparks explode white','Sparks flashing white'],
  shock:['Electro hit','Electro slash','Lightning aura','Sparks explode blue','Sparks flashing blue'],
  mending:['Healing circle','Healing','Holy hit','Green hit','Sparks green','Sparks explode green','Sparks flashing green'],
  survey:['Magic circle 2','Magic circle','Plexus AoE','Plexus','Laser AOE','Sparks blue'],
  roots:['Crystals front attack','Crystals crossfade','Crystals crossfade 2','Stone slash','Stones hit'],
  ward:['Magic shield yellow','Magic shield blue','Magic shield pink'],
  spring:['Buff','Sparks white'],
  veil:['Smoke vortex','Smoke ground','Smoke loop'],
  rally:['Star aura','Sparks yellow','Sparks explode yellow','Sparks flashing yellow'],
  disruption:['Debuff','Sparks flashing pink','Sparks explode pink'],
  travel:['Teleport','Portal green','Portal blue','Portal red','Portal yellow'],
  forage:['Crystal effect green','Crystal effect blue','Crystal effect red'],
  social:['Love aura','Love hit','Sparks pink'],
  melee:['Charge slash red','Charge slash blue','Charge slash purple','AoE slash blue','AoE slash green','AoE slash orange','Snow slash'],
  dust:['Dust ground','Dust puff','Dust hemisphere loop','Dust loop'],
  smoke:['Smoke hemisphere loop','Smoke puff','Smoke AOE explosion'],
  blast:['Explosion','Ground AOE explosion','Meteors AOE'],
} as const;

export type MagicRoute=keyof typeof magicRoutes;
