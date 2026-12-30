// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// L'aide aux touches (TOUCHES › MES BINDS) : les sections dans l'ordre où le jeu les range dans son propre
// profil, avec leur nom français, le nom affiché par le jeu (Options › Keybindings) et leurs actions.
// Une ligne = action | nom français | nom dans le jeu | idée. Idée : « b » un bouton utile sur un manche,
// « a » un axe ; vide : l'action n'apparaît que si tu l'avais réglée. Rien n'est écrit dans le jeu.
import { EN } from "../core/util.js";
const T = `
# seat_general | Seat and modes | Vehicles - Seats and Operator Modes
v_emergency_exit | Emergency seat exit | Emergency Exit Seat
v_eject | Eject | Eject
v_view_look_behind | Look behind | Look behind | b
v_toggle_mining_mode | Mining mode | Toggle Mining Operator Mode | b
v_toggle_salvage_mode | Salvage mode | Toggle Salvage Operator Mode | b
v_toggle_scan_mode | Scan mode | Toggle Scanning Operator Mode | b
v_toggle_missile_mode | Missile mode | | b
v_toggle_guns_mode | Gun mode | |
v_toggle_flight_mode | Flight mode | |
v_toggle_quantum_mode | Quantum mode | |
v_operator_mode_cycle_forward | Next mode | Next Operator Mode | b
v_light_amplification_toggle | Night vision | Light Amplification Toggle | b
v_toggle_all_doors | Doors: open or close (toggle) | |
v_open_all_doors | Open all doors | |
v_close_all_doors | Close all doors | |
v_toggle_all_doorlocks | Doors: lock or unlock (toggle) | |
v_lock_all_doors | Lock all doors | | b
v_lock_all_ports | Lock all ports | |
v_unlock_all_ports | Unlock all ports | |
v_unlock_all_doors | Unlock all doors | | b
v_cycle_industrial_mode | Next industrial mode (mining, salvage…) | |
v_enter_remote_turret_1 | Take remote turret 1 | |
v_enter_remote_turret_2 | Take remote turret 2 | |
v_enter_remote_turret_3 | Take remote turret 3 | |
# spaceship_general | Cockpit | Vehicles - Cockpit
v_self_destruct | Self-destruct | Self Destruct
v_flightready | Flight ready | Flight / Systems Ready | b
v_cooler_throttle_up | Coolers: higher | |
v_cooler_throttle_down | Coolers: lower | |
# vehicle_mfd | Cockpit screens (MFD) | Vehicles - Multi Function Displays (MFDs)
v_mfd_interact_cycle_forwards_short | Next page | MFD - Cycle Page - Forwards (Short Press) | b
v_mfd_interact_cycle_backwards_short | Previous page | MFD - Cycle Page - Backwards (Short Press) | b
v_mfd_movement_up_short | Screen above | |
v_mfd_movement_down_short | Screen below | |
v_mfd_movement_left_short | Screen on the left | |
v_mfd_movement_right_short | Screen on the right | |
v_mfd_select_view_self_status_short | Ship Status page | |
v_mfd_select_view_target_status_short | Target page | |
v_mfd_select_view_comms_short | Communications page | |
v_mfd_select_view_configuration_short | Configuration page | |
v_mfd_select_view_ifcs_short | Flight page (IFCS) | |
v_mfd_select_view_diagnostics_short | Diagnostics page | |
v_mfd_select_view_resource_network_short | Resources page | |
v_mfd_select_view_scanning_short | Scanning page | |
v_mfd_soft_select_mfd_1_short | Select screen 1 | |
v_mfd_soft_select_mfd_2_short | Select screen 2 | |
v_mfd_soft_select_mfd_3_short | Select screen 3 | |
v_mfd_soft_select_mfd_4_short | Select screen 4 | |
v_mfd_soft_select_mfd_5_short | Select screen 5 | |
v_mfd_soft_select_mfd_6_short | Select screen 6 | |
v_mfd_soft_select_mfd_7_short | Select screen 7 | |
v_mfd_soft_select_mfd_8_short | Select screen 8 | |
v_mfd_soft_select_mfd_9_short | Select screen 9 | |
v_mfd_soft_select_mfd_10_short | Select screen 10 | |
# spaceship_view | View | Vehicles - View
v_view_yaw | Look left, right | Look left / right
v_view_pitch | Look up, down | Look up / down
v_view_cycle_fwd | Change camera | Cycle camera view | b
v_view_zoom_in | Zoom in (external view) | Zoom in (3rd person view)
v_view_zoom_out | Zoom out (external view) | Zoom out (3rd person view)
v_view_freelook_mode | Freelook | Freelook (Hold) | b
v_view_dynamic_zoom_abs | Gradual zoom | | a
v_ads_toggle | Precision targeting | Precision Targeting - Toggle On / Off | b
v_ads_hold | Precision targeting (hold) | |
v_ads_stable_max_zoom_hold | Precision targeting: maximum zoom | Precision Targeting - Maximum Zoom (hold)
v_ads_cycle_tracking | Precision targeting: camera tracking | Precision Targeting - Toggle Camera Tracking
# spaceship_movement | Flight | Flight - Movement
v_pitch | Pitch | Pitch | a
v_pitch_up | Pitch up | Pitch up
v_pitch_down | Pitch down | Pitch down
v_yaw | Yaw | Yaw | a
v_yaw_left | Yaw left | Yaw left
v_yaw_right | Yaw right | Yaw right
v_roll | Roll | | a
v_roll_left | Roll left | Roll left
v_roll_right | Roll right | Roll right
v_strafe_vertical | Up, down | | a
v_strafe_up | Up | Strafe up (abs.)
v_strafe_down | Down | Strafe down (abs.)
v_strafe_lateral | Left, right | | a
v_strafe_left | Strafe left | Strafe left (abs.)
v_strafe_right | Strafe right | Strafe right (abs.)
v_strafe_longitudinal | Forward, backward (single axis) | | a
v_strafe_longitudinal_invert | Reverse: invert the throttle | |
v_strafe_forward | Forward | Throttle - Increase
v_strafe_back | Backward | Throttle - Decrease
v_ifcs_throttle_swap_mode | Cruise | Throttle - Cruise Mode - Toggle | b
v_strafe_trim_reset_short | Throttle: release the trim | Throttle - Trim - Release (Short Press)
v_ifcs_vector_decoupling_toggle | Coupled, decoupled | Switch between coupled or decoupled mode | b
v_afterburner | Boost | Boost | b
v_ifcs_speed_limiter_abs | Speed limiter (axis: the lever's position) | | a
v_ifcs_speed_limiter_rel | Speed limiter (axis: push or pull to change) | |
v_ifcs_speed_limiter_increment | Speed limiter + | Speed Limiter - Step Up (tap)
v_ifcs_speed_limiter_decrement | Speed limiter − | Speed Limiter - Step Down (tap)
v_ifcs_speed_limiter_toggle | Speed limiter on/off | |
v_accel_range_abs | Acceleration limiter (axis: the lever's position) | | a
v_accel_range_rel | Acceleration limiter (axis: push or pull to change) | |
v_accel_range_increment | Acceleration limiter + | Acceleration Limiter - Step Up (tap)
v_accel_range_decrement | Acceleration limiter − | Acceleration Limiter - Step Down (tap)
v_space_brake | Spacebrake | Spacebrake | b
v_lock_rotation | Lock rotation | |
v_toggle_landing_system | Landing gear | Landing System (Toggle) | b
v_autoland | Automatic landing | Activate Autoland | b
v_vtol_toggle | VTOL | Enable / Disable Vertical Take-Off and Landing | b
v_transform_cycle | Deploy, fold the ship | | b
v_atc_request | Call the tower (ATC) | | b
v_atc_loading_area_request | Request the loading area | Request Cargo Loading
v_auto_precision_mode_toggle | Auto precision mode | |
v_ifcs_toggle_esp | ESP | | b
v_ifcs_toggle_gforce_safety | G-Safe | |
v_ifcs_gravity_compensation_toggle | Gravity compensation | |
v_ifcs_wind_compensation_toggle | Wind compensation | |
v_ifcs_proximity_assist_toggle | Proximity assist | |
v_ifcs_stability_toggle | Stability | |
v_ifcs_reset_gmeter_max | Reset the G meter | |
v_flight_advanced_hud_toggle | Advanced flight HUD | |
v_master_mode_cycle | Switch SCM / NAV | | b
v_master_mode_cycle_long | Switch SCM / NAV (hold) | Cycle Master Mode (Long Press)
v_master_mode_set_nav | Switch to NAV | |
v_master_mode_set_scm | Switch to SCM | |
v_toggle_jump_request | Jump point: request passage | Jump Drive - Request Jump
# spaceship_quantum | Quantum | Flight - Quantum Travel
v_toggle_qdrive_engagement | Start the quantum jump (hold) | Engage Quantum Drive (Hold) | b
# spaceship_docking | Docking | Flight - Docking
v_toggle_docking_mode | Request docking | Docking (Initiate) | b
v_dock_toggle_view | Docking camera | Toggle Docking Camera
# spaceship_targeting | Targeting | Vehicles - Targeting
v_target_lock_selected | Lock the target | | b
v_target_unlock | Release the target | Unlock Current Target | b
v_auto_targeting_toggle_long | Auto targeting (hold) | Auto Targeting - Toggle On/Off (Long Press)
v_auto_targeting_toggle_short | Auto targeting (tap) | |
v_target_toggle_lock_index_1 | Pin 1: lock | Pin Index 1 - Lock / Unlock Pinned Target
v_target_toggle_lock_index_2 | Pin 2: lock | Pin Index 2 - Lock / Unlock Pinned Target
v_target_toggle_lock_index_3 | Pin 3: lock | Pin Index 3 - Lock / Unlock Pinned Target
v_target_toggle_pin_index_1 | Pin 1: pin the target | Pin Index 1 - Pin / Unpin Selected Target
v_target_toggle_pin_index_2 | Pin 2: pin the target | Pin Index 2 - Pin / Unpin Selected Target
v_target_toggle_pin_index_3 | Pin 3: pin the target | Pin Index 3 - Pin / Unpin Selected Target
v_target_remove_all_pins | Remove all pins | Remove All Pinned Targets
v_look_ahead_enable | Look ahead | |
# spaceship_targeting_advanced | Change target | Vehicles - Target Cycling
v_target_cycle_in_view_fwd | Next target, in view | Cycle Lock - In View - Forward | b
v_target_cycle_in_view_back | Previous target, in view | |
v_target_cycle_in_view_reset | Target under the crosshair | Cycle Lock - In View - Under Reticle | b
v_target_cycle_attacker_fwd | Next attacker | Cycle Lock - Attackers - Forward | b
v_target_cycle_attacker_reset | Closest attacker | Cycle Lock - Attackers - Reset to Closest
v_target_cycle_hostile_fwd | Next hostile | Cycle Lock - Hostiles - Forward | b
v_target_cycle_hostile_reset | Closest hostile | Cycle Lock - Hostiles - Reset to Closest
v_target_cycle_friendly_fwd | Next friendly | Cycle Lock - Friendlies - Forward
v_target_cycle_friendly_reset | Closest friendly | Cycle Lock - Friendlies - Reset to Closest
v_target_cycle_all_fwd | Next target, all | Cycle Lock - All - Forward
v_target_cycle_subitem_fwd | Next part of the target | Cycle Lock - Sub-Target - Forward | b
v_target_cycle_subitem_reset | Back to the whole target | Cycle Lock - Sub-Target - Reset to Main Target
# spaceship_target_hailing | Hailing | Flight - Target Hailing
v_target_hail | Hail the target | Hail Target
# spaceship_radar | Radar | Flight - Radar
v_invoke_ping | Ping | | b
# spaceship_scanning | Scan | Vehicles - Scanning
v_scanning_trigger_scan | Start the scan | | b
v_inc_scan_focus_level | Narrow the scan angle | | b
v_dec_scan_focus_level | Widen the scan angle | | b
# spaceship_mining | Mining | Vehicles - Mining
v_toggle_mining_laser_fire | Mining laser | Fire Mining Laser (Toggle) | b
v_toggle_mining_laser_type | Change laser | Switch Mining Laser (Toggle) | b
v_mining_throttle | Laser power (axis) | Increase Mining Laser Power | a
v_increase_mining_throttle | Laser power + | |
v_decrease_mining_throttle | Laser power − | |
v_mining_use_consumable1 | Mining module 1 | | b
v_mining_use_consumable2 | Mining module 2 | | b
v_mining_use_consumable3 | Mining module 3 | | b
v_mining_use_permanent_modifier | Mining laser: high or low (toggle) | |
v_jettison_volatile_cargo | Jettison the volatile cargo | Jettison Cargo | b
# spaceship_salvage | Salvage | Vehicles - Salvage
tractor_beam_vehicle_increase_distance | Tractor beam: farther | | b
tractor_beam_vehicle_decrease_distance | Tractor beam: closer | | b
v_salvage_toggle_fire_focused | Salvage laser | | b
v_salvage_toggle_fire_left | Left laser | |
v_salvage_toggle_fire_right | Right laser | |
v_salvage_toggle_fire_fracture | Fracture | | b
v_salvage_toggle_fire_disintegrate | Disintegrate | | b
v_salvage_toggle_gimbal_mode | Moving aim, fixed aim | |
v_salvage_reset_gimbal | Recenter the aim | Salvage Mode Gimbal Reset
v_salvage_beam_spacing_abs | Laser spacing (axis, exact position) | |
v_salvage_beam_spacing_rel | Laser spacing (axis) | |
v_salvage_increase_beam_spacing | Laser spacing + | | b
v_salvage_decrease_beam_spacing | Laser spacing − | | b
v_salvage_toggle_beam_spacing_axis | Lasers flat, upright | | b
v_salvage_cycle_modifiers_focused | Change head | | b
v_salvage_focus_all_heads | All heads | Focus all salvage heads
v_salvage_focus_left | Left head | Focus left salvage head
v_salvage_focus_right | Right head | Focus right salvage head
v_salvage_focus_fracture | Fracture tool | Focus Fracture tool
v_salvage_focus_disintegrate | Disintegration tool | |
# turret_movement | Turret | Turret Movement
turret_pitch | Turret: up, down | Pitch | a
turret_yaw | Turret: left, right | Yaw | a
turret_remote_exit | Exit the remote turret | Exit Remote Turret | b
turret_gyromode | Turret: gyro | Turret Gyro Stabilization (Toggle) | b
# turret_advanced | Turret, continued | Turret Advanced
turret_recenter | Recenter turret | Recenter Turret (Hold) | b
turret_limiter_rel_increase | Turret speed + | |
turret_limiter_rel_decrease | Turret speed − | |
turret_change_position | Change the turret position | Change Turret Position
turret_esp_toggle | Turret: ESP | |
# spaceship_weapons | Weapons | Vehicles - Weapons
v_weapon_preset_fire_guns0 | Fire, group 1 | | b
v_weapon_preset_fire_guns1 | Fire, group 2 | | b
v_weapon_preset_fire_guns2 | Fire, group 3 | |
v_weapon_preset_fire_guns3 | Fire, group 4 | |
v_weapon_preset_attack | Fire the selected group | Weapon Preset - Fire
v_weapon_preset_next | Next weapon group | Weapon Presets - Next | b
v_weapon_preset_prev | Previous weapon group | Weapon Presets - Previous | b
v_weapon_gimbals_state_toggle | Gimbals unlocked, locked | Gimbal State - Toggle Locked / Unlocked | b
v_weapon_aim_type_cycle | Aim assist | Aim Mode - Cycle | b
v_weapon_staggered_fire_toggle | Staggered | |
# spaceship_missiles | Missiles and bombs | Vehicles - Missiles
v_weapon_launch_missile | Launch the missiles | Launch Missiles (Tap) | b
v_weapon_cycle_missile_fwd | Next missile type | Cycle Next Missile Type | b
v_weapon_cycle_missile_back | Previous missile type | Cycle Previous Missile Type | b
v_weapon_increase_max_missiles | One more missile | Increase Number of Armed Missiles | b
v_weapon_decrease_max_missiles | One less missile | |
v_weapon_reset_max_missiles | Back to one missile | Reset Number of Armed Missiles
v_weapon_bombing_toggle_desired_impact_point | Bombs: impact point | Bombs - Toggle Desired Impact Point (Tap)
v_weapon_bombing_toggle_desired_impact_point_hold | Bombs: impact point (hold) | |
v_weapon_bombing_hud_range_increase | Bombs: displayed range + | |
v_weapon_bombing_hud_range_decrease | Bombs: displayed range − | |
v_weapon_bombing_hud_range_reset | Bombs: default displayed range | |
# spaceship_defensive | Shields, decoys and noise | Vehicles - Shields and Countermeasures
v_weapon_countermeasure_decoy_launch | Decoy | | b
v_weapon_countermeasure_noise_launch | Noise | | b
v_weapon_countermeasure_decoy_launch_panic | Decoys: drop everything | | b
v_weapon_countermeasure_decoy_burst_increase | Decoys per launch + | |
v_weapon_countermeasure_decoy_burst_decrease | Decoys per launch − | |
v_shield_raise_level_forward | Shields to front | |
v_shield_raise_level_back | Shields to back | |
v_shield_raise_level_left | Shields to left | |
v_shield_raise_level_right | Shields to right | |
v_shield_raise_level_up | Shields to top | |
v_shield_raise_level_down | Shields to bottom | |
v_shield_reset_level | Balance the shields | |
# spaceship_auto_weapons | Auto weapons | |
v_weapon_toggle_ai | Automatic turrets | |
# spaceship_power | Power | Flight - Power
v_power_toggle | Everything on, everything off | Toggle Power - All | b
v_power_toggle_thrusters | Thrusters | Toggle Power - Thrusters
v_power_toggle_shields | Shields | Toggle Power - Shields
v_power_toggle_weapons | Weapons | Toggle Power - Weapons
v_power_set_on | Everything on | |
v_power_set_off | Everything off | |
v_power_set_thrusters_on | Thrusters on | |
v_power_set_thrusters_off | Thrusters off | |
v_power_set_shields_on | Shields on | |
v_power_set_shields_off | Shields off | |
v_power_set_weapons_on | Weapons on | |
v_power_set_weapons_off | Weapons off | |
v_engineering_assignment_engine_increase | Engine power + | Engines - Increase (Tap)
v_engineering_assignment_engine_decrease | Engine power − | Engines - Decrease (Tap)
v_engineering_assignment_engine_max | Engine power to max | Engines - Set to Max (Hold)
v_engineering_assignment_engine_min | Engine power to minimum | Engines - Set to Min (Hold)
v_engineering_assignment_shields_increase | Shield power + | Shields - Increase (Tap)
v_engineering_assignment_shields_decrease | Shield power − | Shields - Decrease (Tap)
v_engineering_assignment_shields_max | Shield power to max | Shields - Set to Max (Hold)
v_engineering_assignment_shields_min | Shield power to minimum | Shields - Set to Min (Hold)
v_engineering_assignment_weapons_increase | Weapon power + | Weapons - Increase (Tap)
v_engineering_assignment_weapons_decrease | Weapon power − | Weapons - Decrease (Tap)
v_engineering_assignment_weapons_max | Weapon power to max | Weapons - Set to Max (Hold)
v_engineering_assignment_weapons_min | Weapon power to minimum | Weapons - Set to Min (Hold)
v_engineering_assignment_reset | Default power distribution | Reset Assignments
# spaceship_hud | Interface | Flight - HUD
v_starmap | Starmap | Map
visor_wipe | Wipe the visor | |
# lights_controller | Lights | Lights
v_lights | Headlights | Headlights (Toggle) | b
# stopwatch | Stopwatch | |
stopwatch_trigger | Start, stop the stopwatch | |
stopwatch_reset | Reset the stopwatch | |
# player | On foot | On Foot - All
jump | Jump | Jump
crouch | Crouch | Crouch
prone | Go prone | Prone
sprint | Sprint | Sprint
attack1 | Fire | Firearm - Attack
reload | Reload | Reload
holster | Holster the weapon | Holster Weapon
toggle_flashlight | Flashlight | Flashlight (Toggle)
thirdperson | External view | Third Person View (Toggle)
# prone | Prone | On Foot - All
prone_rollleft | Roll left | Roll Left (while Prone)
prone_rollright | Roll right | Roll Right (while Prone)
# mapui | Starmap | |
# tractor_beam | Tractor beam, on foot | On Foot - All
tractor_beam_increase_distance | Tractor beam: farther | |
tractor_beam_decrease_distance | Tractor beam: closer | |
# mining | Mining on foot | |
weapon_change_mining_throttle | Handheld laser power | |
# zero_gravity_eva | Zero gravity (EVA) | E.V.A - All
eva_view_yaw | Look left, right | View Left/Right
eva_view_pitch | Look up, down | View Up/Down
eva_roll | Roll | |
eva_strafe_vertical | Up, down | |
eva_strafe_lateral | Left, right | |
eva_strafe_longitudinal | Forward, backward | |
eva_brake | Brake | Brake
eva_boost | Boost | Boost
# zero_gravity_traversal | Zero gravity, on a wall | E.V.A. - Zero-G Traversal
# vehicle_general | Ground vehicle | Ground Vehicle - General
v_horn | Horn | Horn | b
v_view_yaw | Look left, right | Look left / right
v_view_pitch | Look up, down | Look up / down
# vehicle_driver | Vehicle: driving | Ground Vehicle - Movement
v_move_forward | Forward | Drive Forward | a
v_move_back | Backward | Drive Backward | a
v_yaw | Turn | | a
v_brake | Brake | Brake | b
v_boost | Boost | Boost | b
# spectator | Spectator | Electronic Access - Spectator
spectate_next_target | Next player | |
spectate_prev_target | Previous player | |
spectate_rotateyaw | Turn the camera | |
spectate_rotatepitch | Camera: up, down | |
spectate_rotateyaw_mouse | Turn the camera (mouse) | |
spectate_rotatepitch_mouse | Camera: up, down (mouse) | |
spectate_zoom_in | Zoom in | |
spectate_zoom_out | Zoom out | |
# default | General | Social - General
respawn | Respawn | Re-spawn
pl_exit | Exit the seat | Exit seat | b
notification_accept | Accept a request | Notifications - Accept Prompt | b
notification_decline | Decline a request | Notifications - Decline Prompt | b
toggle_contact | CommLink | CommLink App (Toggle)
toggle_chat | Show the chat | Chat Window (Toggle)
ui_select | Menus: confirm | |
ui_secondary_select | Menus: secondary choice | |
ui_hide_hint | Menus: close the hint | |
flashui_up | Menus: up | |
flashui_down | Menus: down | |
flashui_left | Menus: left | |
flashui_right | Menus: right | |
flashui_return | Menus: back | |
flashui_backspace | Menus: erase | |
flashui_kp_2 | Menus: key 2 | |
flashui_kp_3 | Menus: key 3 | |
flashui_kp_4 | Menus: key 4 | |
flashui_kp_7 | Menus: key 7 | |
ready | Ready (Arena Commander) | |
retry | Retry (Arena Commander) | |
# player_emotes | Emotes | Social - Emotes
emote_agree | Agree | |
emote_cs_yes | Hand signal: yes | |
emote_cs_no | Hand signal: no | |
emote_cs_stop | Hand signal: stop | |
emote_cs_forward | Hand signal: forward | |
emote_cs_left | Hand signal: left | |
emote_cs_right | Hand signal: right | |
emote_salute | Salute | |
emote_attention | Attention | |
emote_atease | At ease | |
emote_clap | Clap | |
emote_dance | Dance | |
emote_sit | Sit | |
emote_wait | Wait | |
emote_whistle | Whistle | |
emote_rude | Rude gesture | |
emote_burp | Burp | |
# player_input_optical_tracking | Voice and head tracking | VOIP, FOIP and Head Tracking
headtrack_enabled | Head tracking on/off | | b
headtrack_recenter_device | Recenter head tracking (with Helm's own: Settings › Head tracking, SET) | | b
foip_pushtotalk | Talk on the radio | VOIP Push To Talk | b
foip_pushtotalk_proximity | Talk to those near you | VOIP Push To Talk (Proximity only)
# player_choice | Interactions | Quick Keys, Interactions, and Inner Thought
pc_interaction_mode | Interaction mode | Interaction Mode | b
pc_select | Confirm the interaction | Activate Interaction
pc_focus | Look closely | Focus
# view_director_mode | Camera | Camera - Advanced Camera Controls
view_save_view_1 | Save view 1 | Save View 1
view_save_view_2 | Save view 2 | Save View 2
view_save_view_3 | Save view 3 | Save View 3
view_save_view_4 | Save view 4 | Save View 4
view_save_view_5 | Save view 5 | Save View 5
view_save_view_6 | Save view 6 | Save View 6
view_save_view_7 | Save view 7 | Save View 7
view_save_view_8 | Save view 8 | Save View 8
view_save_view_9 | Save view 9 | Save View 9
view_load_view_1 | Go to view 1 | Load View 1
view_load_view_2 | Go to view 2 | Load View 2
view_load_view_3 | Go to view 3 | Load View 3
view_load_view_4 | Go to view 4 | Load View 4
view_load_view_5 | Go to view 5 | Load View 5
view_load_view_6 | Go to view 6 | Load View 6
view_load_view_7 | Go to view 7 | Load View 7
view_load_view_8 | Go to view 8 | Load View 8
view_load_view_9 | Go to view 9 | Load View 9
# RemoteRigidEntityController | Remote-controlled objects | |
# server_renderer | Misc | |
`;
const AILLEURS = { RemoteRigidEntityController: "Remote-controlled objects", server_renderer: "Misc" };
export const SECTIONS = [];
const SEULE = new Map(); // action → sa section, quand elle n'existe que dans une seule
export const NOMS = new Map(); // « section/action » → { fr, en, idee }
for (const l of T.trim().split("\n")) {
  const c = l.replace(/^# /, "").split("|").map((x) => x.trim()); if (EN) { c[1] = c[2] || AILLEURS[c[0]] || c[1]; c[2] = ""; } // en anglais : le nom du jeu, une seule fois
  if (l.startsWith("#")) SECTIONS.push({ id: c[0], fr: c[1], en: c[2] || "", actions: [] });
  else { const s = SECTIONS[SECTIONS.length - 1]; s.actions.push(c[0]); NOMS.set(s.id + "/" + c[0], { fr: c[1], en: c[2] || "", idee: c[3] || "" }); SEULE.set(c[0], SEULE.has(c[0]) ? "" : s.id); }
}
const RANG = new Map(SECTIONS.map((s, i) => [s.id, i]));

const vrais = (a) => (a ? a.binds.filter((b) => !b.cleared) : []);
// Une action a pu changer de section d'une version du jeu à l'autre (les portes, par exemple) : elle suit la liste
const cleDe = (s, a) => (!NOMS.has(s + "/" + a) && SEULE.get(a) ? SEULE.get(a) : s) + "/" + a;
// Deux noms pour la même ligne du jeu, d'une version à l'autre : l'ancien bouton compte pour le nouveau nom
const MEME = { v_target_under_reticle: "v_target_cycle_in_view_reset", v_ifcs_speed_limiter_up: "v_ifcs_speed_limiter_increment", v_ifcs_speed_limiter_down: "v_ifcs_speed_limiter_decrement", v_accel_range_up: "v_accel_range_increment", v_accel_range_down: "v_accel_range_decrement" };
const index = (d) => { const m = new Map(); for (const s of (d && d.maps) || []) for (const a of s.actions) { const k = cleDe(s.name, MEME[a.name] || a.name), v = m.get(k); if (!v || !vrais(v).length) m.set(k, a); } return m; };
// Touches d'origine du jeu pour les actions que Helm envoie au clavier : si Helm utilise l'une d'elles et que tu n'as
// rien changé au clavier, il n'y a rien à refaire. (Énergie : F5 armes, F6 moteurs, F7 boucliers, F8 par défaut, vu en jeu.
// Boucliers et approche auto : le jeu n'a aucune touche d'origine, elles sont donc à régler.)
const EA = "v_engineering_assignment_", ORIGINE = { [EA + "weapons_increase"]: ["f5"], [EA + "engine_increase"]: ["f6"], [EA + "shields_increase"]: ["f7"], [EA + "reset"]: ["f8"],
  v_space_brake: ["x"], v_weapon_countermeasure_decoy_launch: ["h"], v_weapon_countermeasure_noise_launch: ["j"], v_weapon_increase_max_missiles: ["g"], turret_recenter: ["c"], turret_gyromode: ["e"], notification_accept: ["^"], notification_decline: ["$"] };
// La liste à refaire. avant : le profil de départ ; jeu : celui que le jeu utilise maintenant ;
// marques : ce que tu as coché toi-même (« fait » ou « non ») ; helm : action → touche que Helm envoie.
export function liste({ avant, jeu, marques = {}, helm = {} }) {
  const A = index(avant), J = index(jeu), ou = new Map();
  for (const cle of [...A.keys(), ...J.keys(), ...NOMS.keys()]) { const i = cle.indexOf("/"), s = cle.slice(0, i), a = cle.slice(i + 1); if (!ou.has(s)) ou.set(s, new Set()); ou.get(s).add(a); }
  const out = [], sections = [...SECTIONS, ...[...ou.keys()].filter((s) => !RANG.has(s)).map((id) => ({ id, fr: id, en: "", actions: [] }))];
  const vuHelm = new Set();
  for (const s of sections) {
    const noms = [...s.actions, ...[...(ou.get(s.id) || [])].filter((a) => !s.actions.includes(a)).sort()], rows = [];
    for (const nom of noms) {
      const cle = s.id + "/" + nom, n = NOMS.get(cle) || {}, av = vrais(A.get(cle)), mt = vrais(J.get(cle)), m = marques[cle] || "";
      const h = helm[nom] && !vuHelm.has(nom) && (av.length || mt.length || NOMS.has(cle)) ? helm[nom] : "";
      if (h) vuHelm.add(nom);
      const sien = J.get(cle) && J.get(cle).binds.some((b) => b.dev.startsWith("kb")), dorigine = h && (ORIGINE[nom] || []).includes(h) && !sien;
      // « rien » : jamais réglée, sans idée. Seulement dans TOUT, et jamais comptée
      const genre = av.length || (h && !dorigine) ? "refaire" : n.idee ? "idee" : mt.length ? "plus" : "rien";
      // Faite : le jeu a une touche pour elle. La touche de clavier que Helm envoie est un plus (Iris, les boutons de Helm) quand
      // elle est déjà sur une manette ou la souris. Au clavier, c'est celle de Helm qu'il faut.
      const helmOk = !h || dorigine || mt.some((b) => b.helm === h), auto = mt.length > 0 && (helmOk || mt.some((b) => !b.dev.startsWith("kb")));
      rows.push({ cle, section: s.id, nom, fr: n.fr || "", en: n.en || "", axe: n.idee === "a" || [...av, ...mt].some((b) => /^(x|y|z|rotx|roty|rotz|slider\d)$/.test(b.key)), genre, avant: av, jeu: mt, helm: h, helmOk, auto, etat: m === "non" ? "non" : auto || m === "fait" ? "fait" : "" });
    }
    if (rows.length) out.push({ id: s.id, fr: s.fr, en: s.en, rows, total: rows.filter((r) => r.genre === "refaire").length, faits: rows.filter((r) => r.genre === "refaire" && r.etat).length });
  }
  return out;
}
// Boutons déjà pris dans une section : appareil → boutons, pour ne pas mettre deux fois le même
export function pris(sec) {
  const o = new Map();
  for (const r of sec.rows) for (const b of r.jeu) { if (!o.has(b.dev)) o.set(b.dev, new Set()); o.get(b.dev).add(b.key); }
  return o;
}
