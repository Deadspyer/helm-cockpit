// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// L'aide aux touches (TOUCHES › MES BINDS) : les sections dans l'ordre où le jeu les range dans son propre
// profil, avec leur nom français, le nom affiché par le jeu (Options › Keybindings) et leurs actions.
// Une ligne = action | nom français | nom dans le jeu | idée. Idée : « b » un bouton utile sur un manche,
// « a » un axe ; vide : l'action n'apparaît que si tu l'avais réglée. Rien n'est écrit dans le jeu.
import { EN } from "../core/util.js";
const T = `
# seat_general | Siège et modes | Vehicles - Seats and Operator Modes
v_emergency_exit | Sortie d'urgence du siège | Emergency Exit Seat
v_eject | Éjection | Eject
v_view_look_behind | Regarder derrière | Look behind | b
v_toggle_mining_mode | Mode minage | Toggle Mining Operator Mode | b
v_toggle_salvage_mode | Mode salvage | Toggle Salvage Operator Mode | b
v_toggle_scan_mode | Mode scan | Toggle Scanning Operator Mode | b
v_toggle_missile_mode | Mode missiles | | b
v_toggle_guns_mode | Mode canons | |
v_toggle_flight_mode | Mode vol | |
v_toggle_quantum_mode | Mode quantum | |
v_operator_mode_cycle_forward | Mode suivant | Next Operator Mode | b
v_light_amplification_toggle | Night vision | Light Amplification Toggle | b
v_toggle_all_doors | Portes : ouvrir ou fermer (bascule) | |
v_open_all_doors | Ouvrir toutes les portes | |
v_close_all_doors | Fermer toutes les portes | |
v_toggle_all_doorlocks | Portes : verrouiller ou déverrouiller (bascule) | |
v_lock_all_doors | Verrouiller toutes les portes | | b
v_lock_all_ports | Verrouiller tous les accès | |
v_unlock_all_ports | Déverrouiller tous les accès | |
v_unlock_all_doors | Déverrouiller toutes les portes | | b
v_cycle_industrial_mode | Mode industriel suivant (minage, salvage…) | |
v_enter_remote_turret_1 | Prendre la tourelle à distance 1 | |
v_enter_remote_turret_2 | Prendre la tourelle à distance 2 | |
v_enter_remote_turret_3 | Prendre la tourelle à distance 3 | |
# spaceship_general | Cockpit | Vehicles - Cockpit
v_self_destruct | Autodestruction | Self Destruct
v_flightready | Flight ready | Flight / Systems Ready | b
v_cooler_throttle_up | Coolers : plus fort | |
v_cooler_throttle_down | Coolers : moins fort | |
# vehicle_mfd | Écrans du cockpit (MFD) | Vehicles - Multi Function Displays (MFDs)
v_mfd_interact_cycle_forwards_short | Page suivante | MFD - Cycle Page - Forwards (Short Press) | b
v_mfd_interact_cycle_backwards_short | Page précédente | MFD - Cycle Page - Backwards (Short Press) | b
v_mfd_movement_up_short | Écran du dessus | |
v_mfd_movement_down_short | Écran du dessous | |
v_mfd_movement_left_short | Écran de gauche | |
v_mfd_movement_right_short | Écran de droite | |
v_mfd_select_view_self_status_short | Page État du vaisseau | |
v_mfd_select_view_target_status_short | Page Cible | |
v_mfd_select_view_comms_short | Page Communications | |
v_mfd_select_view_configuration_short | Page Configuration | |
v_mfd_select_view_ifcs_short | Page Vol (IFCS) | |
v_mfd_select_view_diagnostics_short | Page Diagnostic | |
v_mfd_select_view_resource_network_short | Page Ressources | |
v_mfd_select_view_scanning_short | Page Scan | |
v_mfd_soft_select_mfd_1_short | Choisir l'écran 1 | |
v_mfd_soft_select_mfd_2_short | Choisir l'écran 2 | |
v_mfd_soft_select_mfd_3_short | Choisir l'écran 3 | |
v_mfd_soft_select_mfd_4_short | Choisir l'écran 4 | |
v_mfd_soft_select_mfd_5_short | Choisir l'écran 5 | |
v_mfd_soft_select_mfd_6_short | Choisir l'écran 6 | |
v_mfd_soft_select_mfd_7_short | Choisir l'écran 7 | |
v_mfd_soft_select_mfd_8_short | Choisir l'écran 8 | |
v_mfd_soft_select_mfd_9_short | Choisir l'écran 9 | |
v_mfd_soft_select_mfd_10_short | Choisir l'écran 10 | |
# spaceship_view | Vue | Vehicles - View
v_view_yaw | Regarder à gauche, à droite | Look left / right
v_view_pitch | Regarder en haut, en bas | Look up / down
v_view_cycle_fwd | Changer de caméra | Cycle camera view | b
v_view_zoom_in | Zoom avant (vue extérieure) | Zoom in (3rd person view)
v_view_zoom_out | Zoom arrière (vue extérieure) | Zoom out (3rd person view)
v_view_freelook_mode | Regard libre | Freelook (Hold) | b
v_view_dynamic_zoom_abs | Zoom progressif | | a
v_ads_toggle | Visée de précision | Precision Targeting - Toggle On / Off | b
v_ads_hold | Visée de précision (maintenir) | |
v_ads_stable_max_zoom_hold | Visée de précision : zoom maximum | Precision Targeting - Maximum Zoom (hold)
v_ads_cycle_tracking | Visée de précision : suivi de caméra | Precision Targeting - Toggle Camera Tracking
# spaceship_movement | Pilotage | Flight - Movement
v_pitch | Tangage | Pitch | a
v_pitch_up | Cabrer | Pitch up
v_pitch_down | Piquer | Pitch down
v_yaw | Lacet | Yaw | a
v_yaw_left | Lacet à gauche | Yaw left
v_yaw_right | Lacet à droite | Yaw right
v_roll | Roulis | | a
v_roll_left | Roulis à gauche | Roll left
v_roll_right | Roulis à droite | Roll right
v_strafe_vertical | Monter, descendre | | a
v_strafe_up | Monter | Strafe up (abs.)
v_strafe_down | Descendre | Strafe down (abs.)
v_strafe_lateral | Gauche, droite | | a
v_strafe_left | Glisser à gauche | Strafe left (abs.)
v_strafe_right | Glisser à droite | Strafe right (abs.)
v_strafe_longitudinal | Avancer, reculer (un seul axe) | | a
v_strafe_longitudinal_invert | Marche arrière : inverser les gaz | |
v_strafe_forward | Avancer | Throttle - Increase
v_strafe_back | Reculer | Throttle - Decrease
v_ifcs_throttle_swap_mode | Cruise | Throttle - Cruise Mode - Toggle | b
v_strafe_trim_reset_short | Gaz : relâcher le réglage | Throttle - Trim - Release (Short Press)
v_ifcs_vector_decoupling_toggle | Couplé, découplé | Switch between coupled or decoupled mode | b
v_afterburner | Boost | Boost | b
v_ifcs_speed_limiter_abs | Limiteur de vitesse (axe : la position du levier) | | a
v_ifcs_speed_limiter_rel | Limiteur de vitesse (axe : pousse ou tire pour changer) | |
v_ifcs_speed_limiter_increment | Limiteur de vitesse + | Speed Limiter - Step Up (tap)
v_ifcs_speed_limiter_decrement | Limiteur de vitesse − | Speed Limiter - Step Down (tap)
v_ifcs_speed_limiter_toggle | Limiteur de vitesse marche/arrêt | |
v_accel_range_abs | Limiteur d'accélération (axe : la position du levier) | | a
v_accel_range_rel | Limiteur d'accélération (axe : pousse ou tire pour changer) | |
v_accel_range_increment | Limiteur d'accélération + | Acceleration Limiter - Step Up (tap)
v_accel_range_decrement | Limiteur d'accélération − | Acceleration Limiter - Step Down (tap)
v_space_brake | Spacebrake | Spacebrake | b
v_lock_rotation | Bloquer la rotation | |
v_toggle_landing_system | Train d'atterrissage | Landing System (Toggle) | b
v_autoland | Atterrissage automatique | Activate Autoland | b
v_vtol_toggle | VTOL | Enable / Disable Vertical Take-Off and Landing | b
v_transform_cycle | Déployer, replier le vaisseau | | b
v_atc_request | Appeler la tour (ATC) | | b
v_atc_loading_area_request | Demander la zone de chargement | Request Cargo Loading
v_auto_precision_mode_toggle | Mode de précision auto | |
v_ifcs_toggle_esp | ESP | | b
v_ifcs_toggle_gforce_safety | G-Safe | |
v_ifcs_gravity_compensation_toggle | Compensation de gravité | |
v_ifcs_wind_compensation_toggle | Compensation du vent | |
v_ifcs_proximity_assist_toggle | Aide de proximité | |
v_ifcs_stability_toggle | Stabilité | |
v_ifcs_reset_gmeter_max | Remettre le compteur de G à zéro | |
v_flight_advanced_hud_toggle | HUD de vol avancé | |
v_master_mode_cycle | Changer SCM / NAV | | b
v_master_mode_cycle_long | Changer SCM / NAV (appui long) | Cycle Master Mode (Long Press)
v_master_mode_set_nav | Passer en NAV | |
v_master_mode_set_scm | Passer en SCM | |
v_toggle_jump_request | Jump point : demander le passage | Jump Drive - Request Jump
# spaceship_quantum | Quantum | Flight - Quantum Travel
v_toggle_qdrive_engagement | Lancer le saut quantique (maintenir) | Engage Quantum Drive (Hold) | b
# spaceship_docking | Docking | Flight - Docking
v_toggle_docking_mode | Demander le docking | Docking (Initiate) | b
v_dock_toggle_view | Caméra de docking | Toggle Docking Camera
# spaceship_targeting | Ciblage | Vehicles - Targeting
v_target_lock_selected | Verrouiller la cible | | b
v_target_unlock | Lâcher la cible | Unlock Current Target | b
v_auto_targeting_toggle_long | Ciblage auto (appui long) | Auto Targeting - Toggle On/Off (Long Press)
v_auto_targeting_toggle_short | Ciblage auto (appui court) | |
v_target_toggle_lock_index_1 | Épingle 1 : verrouiller | Pin Index 1 - Lock / Unlock Pinned Target
v_target_toggle_lock_index_2 | Épingle 2 : verrouiller | Pin Index 2 - Lock / Unlock Pinned Target
v_target_toggle_lock_index_3 | Épingle 3 : verrouiller | Pin Index 3 - Lock / Unlock Pinned Target
v_target_toggle_pin_index_1 | Épingle 1 : épingler la cible | Pin Index 1 - Pin / Unpin Selected Target
v_target_toggle_pin_index_2 | Épingle 2 : épingler la cible | Pin Index 2 - Pin / Unpin Selected Target
v_target_toggle_pin_index_3 | Épingle 3 : épingler la cible | Pin Index 3 - Pin / Unpin Selected Target
v_target_remove_all_pins | Retirer toutes les épingles | Remove All Pinned Targets
v_look_ahead_enable | Regard anticipé | |
# spaceship_targeting_advanced | Changer de cible | Vehicles - Target Cycling
v_target_cycle_in_view_fwd | Cible suivante, dans la vue | Cycle Lock - In View - Forward | b
v_target_cycle_in_view_back | Cible précédente, dans la vue | |
v_target_cycle_in_view_reset | Cible sous le viseur | Cycle Lock - In View - Under Reticle | b
v_target_cycle_attacker_fwd | Attaquant suivant | Cycle Lock - Attackers - Forward | b
v_target_cycle_attacker_reset | Attaquant le plus proche | Cycle Lock - Attackers - Reset to Closest
v_target_cycle_hostile_fwd | Ennemi suivant | Cycle Lock - Hostiles - Forward | b
v_target_cycle_hostile_reset | Ennemi le plus proche | Cycle Lock - Hostiles - Reset to Closest
v_target_cycle_friendly_fwd | Allié suivant | Cycle Lock - Friendlies - Forward
v_target_cycle_friendly_reset | Allié le plus proche | Cycle Lock - Friendlies - Reset to Closest
v_target_cycle_all_fwd | Cible suivante, toutes | Cycle Lock - All - Forward
v_target_cycle_subitem_fwd | Partie de la cible suivante | Cycle Lock - Sub-Target - Forward | b
v_target_cycle_subitem_reset | Revenir à la cible entière | Cycle Lock - Sub-Target - Reset to Main Target
# spaceship_target_hailing | Appels | Flight - Target Hailing
v_target_hail | Héler la cible | Hail Target
# spaceship_radar | Radar | Flight - Radar
v_invoke_ping | Ping | | b
# spaceship_scanning | Scan | Vehicles - Scanning
v_scanning_trigger_scan | Lancer le scan | | b
v_inc_scan_focus_level | Resserrer l'angle du scan | | b
v_dec_scan_focus_level | Élargir l'angle du scan | | b
# spaceship_mining | Minage | Vehicles - Mining
v_toggle_mining_laser_fire | Laser de minage | Fire Mining Laser (Toggle) | b
v_toggle_mining_laser_type | Changer de laser | Switch Mining Laser (Toggle) | b
v_mining_throttle | Puissance du laser (axe) | Increase Mining Laser Power | a
v_increase_mining_throttle | Puissance du laser + | |
v_decrease_mining_throttle | Puissance du laser − | |
v_mining_use_consumable1 | Module de minage 1 | | b
v_mining_use_consumable2 | Module de minage 2 | | b
v_mining_use_consumable3 | Module de minage 3 | | b
v_mining_use_permanent_modifier | Laser de minage : fort ou faible (bascule) | |
v_jettison_volatile_cargo | Larguer la cargaison dangereuse | Jettison Cargo | b
# spaceship_salvage | Salvage | Vehicles - Salvage
tractor_beam_vehicle_increase_distance | Rayon tracteur : éloigner | | b
tractor_beam_vehicle_decrease_distance | Rayon tracteur : rapprocher | | b
v_salvage_toggle_fire_focused | Laser de salvage | | b
v_salvage_toggle_fire_left | Laser de gauche | |
v_salvage_toggle_fire_right | Laser de droite | |
v_salvage_toggle_fire_fracture | Fracturer | | b
v_salvage_toggle_fire_disintegrate | Désintégrer | | b
v_salvage_toggle_gimbal_mode | Visée mobile, visée fixe | |
v_salvage_reset_gimbal | Recentrer la visée | Salvage Mode Gimbal Reset
v_salvage_beam_spacing_abs | Écart des lasers (axe, position exacte) | |
v_salvage_beam_spacing_rel | Écart des lasers (axe) | |
v_salvage_increase_beam_spacing | Écart des lasers + | | b
v_salvage_decrease_beam_spacing | Écart des lasers − | | b
v_salvage_toggle_beam_spacing_axis | Lasers à plat, debout | | b
v_salvage_cycle_modifiers_focused | Changer de tête | | b
v_salvage_focus_all_heads | Toutes les têtes | Focus all salvage heads
v_salvage_focus_left | Tête de gauche | Focus left salvage head
v_salvage_focus_right | Tête de droite | Focus right salvage head
v_salvage_focus_fracture | Outil de fracture | Focus Fracture tool
v_salvage_focus_disintegrate | Outil de désintégration | |
# turret_movement | Tourelle | Turret Movement
turret_pitch | Tourelle : haut, bas | Pitch | a
turret_yaw | Tourelle : gauche, droite | Yaw | a
turret_remote_exit | Quitter la tourelle à distance | Exit Remote Turret | b
turret_gyromode | Tourelle : gyroscope | Turret Gyro Stabilization (Toggle) | b
# turret_advanced | Tourelle, suite | Turret Advanced
turret_recenter | Recentrer la tourelle | Recenter Turret (Hold) | b
turret_limiter_rel_increase | Vitesse de la tourelle + | |
turret_limiter_rel_decrease | Vitesse de la tourelle − | |
turret_change_position | Changer la position de la tourelle | Change Turret Position
turret_esp_toggle | Tourelle : ESP | |
# spaceship_weapons | Armes | Vehicles - Weapons
v_weapon_preset_fire_guns0 | Tirer, groupe 1 | | b
v_weapon_preset_fire_guns1 | Tirer, groupe 2 | | b
v_weapon_preset_fire_guns2 | Tirer, groupe 3 | |
v_weapon_preset_fire_guns3 | Tirer, groupe 4 | |
v_weapon_preset_attack | Tirer le groupe choisi | Weapon Preset - Fire
v_weapon_preset_next | Groupe d'armes suivant | Weapon Presets - Next | b
v_weapon_preset_prev | Groupe d'armes précédent | Weapon Presets - Previous | b
v_weapon_gimbals_state_toggle | Gimbals libres, bloqués | Gimbal State - Toggle Locked / Unlocked | b
v_weapon_aim_type_cycle | Aide à la visée | Aim Mode - Cycle | b
v_weapon_staggered_fire_toggle | Staggered | |
# spaceship_missiles | Missiles et bombes | Vehicles - Missiles
v_weapon_launch_missile | Lancer les missiles | Launch Missiles (Tap) | b
v_weapon_cycle_missile_fwd | Type de missile suivant | Cycle Next Missile Type | b
v_weapon_cycle_missile_back | Type de missile précédent | Cycle Previous Missile Type | b
v_weapon_increase_max_missiles | Un missile de plus | Increase Number of Armed Missiles | b
v_weapon_decrease_max_missiles | Un missile de moins | |
v_weapon_reset_max_missiles | Remettre à un missile | Reset Number of Armed Missiles
v_weapon_bombing_toggle_desired_impact_point | Bombes : point d'impact | Bombs - Toggle Desired Impact Point (Tap)
v_weapon_bombing_toggle_desired_impact_point_hold | Bombes : point d'impact (maintenir) | |
v_weapon_bombing_hud_range_increase | Bombes : portée affichée + | |
v_weapon_bombing_hud_range_decrease | Bombes : portée affichée − | |
v_weapon_bombing_hud_range_reset | Bombes : portée affichée d'origine | |
# spaceship_defensive | Boucliers, decoys et noise | Vehicles - Shields and Countermeasures
v_weapon_countermeasure_decoy_launch | Decoy | | b
v_weapon_countermeasure_noise_launch | Noise | | b
v_weapon_countermeasure_decoy_launch_panic | Decoys : tout lâcher | | b
v_weapon_countermeasure_decoy_burst_increase | Decoys par tir + | |
v_weapon_countermeasure_decoy_burst_decrease | Decoys par tir − | |
v_shield_raise_level_forward | Boucliers vers l'avant | |
v_shield_raise_level_back | Boucliers vers l'arrière | |
v_shield_raise_level_left | Boucliers vers la gauche | |
v_shield_raise_level_right | Boucliers vers la droite | |
v_shield_raise_level_up | Boucliers vers le haut | |
v_shield_raise_level_down | Boucliers vers le bas | |
v_shield_reset_level | Équilibrer les boucliers | |
# spaceship_auto_weapons | Armes auto | |
v_weapon_toggle_ai | Tourelles automatiques | |
# spaceship_power | Énergie | Flight - Power
v_power_toggle | Tout allumer, tout couper | Toggle Power - All | b
v_power_toggle_thrusters | Propulseurs | Toggle Power - Thrusters
v_power_toggle_shields | Boucliers | Toggle Power - Shields
v_power_toggle_weapons | Armes | Toggle Power - Weapons
v_power_set_on | Tout allumer | |
v_power_set_off | Tout couper | |
v_power_set_thrusters_on | Allumer les propulseurs | |
v_power_set_thrusters_off | Couper les propulseurs | |
v_power_set_shields_on | Allumer les boucliers | |
v_power_set_shields_off | Couper les boucliers | |
v_power_set_weapons_on | Allumer les armes | |
v_power_set_weapons_off | Couper les armes | |
v_engineering_assignment_engine_increase | Énergie moteurs + | Engines - Increase (Tap)
v_engineering_assignment_engine_decrease | Énergie moteurs − | Engines - Decrease (Tap)
v_engineering_assignment_engine_max | Énergie moteurs à fond | Engines - Set to Max (Hold)
v_engineering_assignment_engine_min | Énergie moteurs au minimum | Engines - Set to Min (Hold)
v_engineering_assignment_shields_increase | Énergie boucliers + | Shields - Increase (Tap)
v_engineering_assignment_shields_decrease | Énergie boucliers − | Shields - Decrease (Tap)
v_engineering_assignment_shields_max | Énergie boucliers à fond | Shields - Set to Max (Hold)
v_engineering_assignment_shields_min | Énergie boucliers au minimum | Shields - Set to Min (Hold)
v_engineering_assignment_weapons_increase | Énergie armes + | Weapons - Increase (Tap)
v_engineering_assignment_weapons_decrease | Énergie armes − | Weapons - Decrease (Tap)
v_engineering_assignment_weapons_max | Énergie armes à fond | Weapons - Set to Max (Hold)
v_engineering_assignment_weapons_min | Énergie armes au minimum | Weapons - Set to Min (Hold)
v_engineering_assignment_reset | Répartition par défaut | Reset Assignments
# spaceship_hud | Interface | Flight - HUD
v_starmap | Starmap | Map
visor_wipe | Essuyer la visière | |
# lights_controller | Feux | Lights
v_lights | Phares | Headlights (Toggle) | b
# stopwatch | Chronomètre | |
stopwatch_trigger | Lancer, arrêter le chronomètre | |
stopwatch_reset | Remettre le chronomètre à zéro | |
# player | À pied | On Foot - All
jump | Sauter | Jump
crouch | S'accroupir | Crouch
prone | S'allonger | Prone
sprint | Courir | Sprint
attack1 | Tirer | Firearm - Attack
reload | Recharger | Reload
holster | Ranger l'arme | Holster Weapon
toggle_flashlight | Lampe | Flashlight (Toggle)
thirdperson | Vue extérieure | Third Person View (Toggle)
# prone | Allongé | On Foot - All
prone_rollleft | Rouler à gauche | Roll Left (while Prone)
prone_rollright | Rouler à droite | Roll Right (while Prone)
# mapui | Starmap | |
# tractor_beam | Rayon tracteur, à pied | On Foot - All
tractor_beam_increase_distance | Rayon tracteur : éloigner | |
tractor_beam_decrease_distance | Rayon tracteur : rapprocher | |
# mining | Minage à pied | |
weapon_change_mining_throttle | Puissance du laser à main | |
# zero_gravity_eva | Gravité zéro (EVA) | E.V.A - All
eva_view_yaw | Regarder à gauche, à droite | View Left/Right
eva_view_pitch | Regarder en haut, en bas | View Up/Down
eva_roll | Roulis | |
eva_strafe_vertical | Monter, descendre | |
eva_strafe_lateral | Gauche, droite | |
eva_strafe_longitudinal | Avancer, reculer | |
eva_brake | Frein | Brake
eva_boost | Boost | Boost
# zero_gravity_traversal | Gravité zéro, sur une paroi | E.V.A. - Zero-G Traversal
# vehicle_general | Véhicule au sol | Ground Vehicle - General
v_horn | Klaxon | Horn | b
v_view_yaw | Regarder à gauche, à droite | Look left / right
v_view_pitch | Regarder en haut, en bas | Look up / down
# vehicle_driver | Véhicule : conduite | Ground Vehicle - Movement
v_move_forward | Avancer | Drive Forward | a
v_move_back | Reculer | Drive Backward | a
v_yaw | Tourner | | a
v_brake | Frein | Brake | b
v_boost | Boost | Boost | b
# spectator | Spectateur | Electronic Access - Spectator
spectate_next_target | Joueur suivant | |
spectate_prev_target | Joueur précédent | |
spectate_rotateyaw | Tourner la caméra | |
spectate_rotatepitch | Caméra : haut, bas | |
spectate_rotateyaw_mouse | Tourner la caméra (souris) | |
spectate_rotatepitch_mouse | Caméra : haut, bas (souris) | |
spectate_zoom_in | Zoom avant | |
spectate_zoom_out | Zoom arrière | |
# default | Général | Social - General
respawn | Réapparaître | Re-spawn
pl_exit | Quitter le siège | Exit seat | b
notification_accept | Accepter une demande | Notifications - Accept Prompt | b
notification_decline | Refuser une demande | Notifications - Decline Prompt | b
toggle_contact | CommLink | CommLink App (Toggle)
toggle_chat | Afficher le chat | Chat Window (Toggle)
ui_select | Menus : valider | |
ui_secondary_select | Menus : second choix | |
ui_hide_hint | Menus : fermer l'aide | |
flashui_up | Menus : haut | |
flashui_down | Menus : bas | |
flashui_left | Menus : gauche | |
flashui_right | Menus : droite | |
flashui_return | Menus : retour | |
flashui_backspace | Menus : effacer | |
flashui_kp_2 | Menus : touche 2 | |
flashui_kp_3 | Menus : touche 3 | |
flashui_kp_4 | Menus : touche 4 | |
flashui_kp_7 | Menus : touche 7 | |
ready | Prêt (Arena Commander) | |
retry | Recommencer (Arena Commander) | |
# player_emotes | Émotes | Social - Emotes
emote_agree | D'accord | |
emote_cs_yes | Signe : oui | |
emote_cs_no | Signe : non | |
emote_cs_stop | Signe : stop | |
emote_cs_forward | Signe : en avant | |
emote_cs_left | Signe : à gauche | |
emote_cs_right | Signe : à droite | |
emote_salute | Saluer | |
emote_attention | Garde-à-vous | |
emote_atease | Repos | |
emote_clap | Applaudir | |
emote_dance | Danser | |
emote_sit | S'asseoir | |
emote_wait | Attendre | |
emote_whistle | Siffler | |
emote_rude | Geste grossier | |
emote_burp | Roter | |
# player_input_optical_tracking | Voix et suivi de la tête | VOIP, FOIP and Head Tracking
headtrack_enabled | Suivi de la tête marche/arrêt | | b
headtrack_recenter_device | Recentrer le suivi de la tête (avec celui de Helm : Réglages › Suivi de la tête, DÉFINIR) | | b
foip_pushtotalk | Parler à la radio | VOIP Push To Talk | b
foip_pushtotalk_proximity | Parler à côté de toi | VOIP Push To Talk (Proximity only)
# player_choice | Interactions | Quick Keys, Interactions, and Inner Thought
pc_interaction_mode | Mode interaction | Interaction Mode | b
pc_select | Valider l'interaction | Activate Interaction
pc_focus | Regarder de près | Focus
# view_director_mode | Caméra | Camera - Advanced Camera Controls
view_save_view_1 | Enregistrer la vue 1 | Save View 1
view_save_view_2 | Enregistrer la vue 2 | Save View 2
view_save_view_3 | Enregistrer la vue 3 | Save View 3
view_save_view_4 | Enregistrer la vue 4 | Save View 4
view_save_view_5 | Enregistrer la vue 5 | Save View 5
view_save_view_6 | Enregistrer la vue 6 | Save View 6
view_save_view_7 | Enregistrer la vue 7 | Save View 7
view_save_view_8 | Enregistrer la vue 8 | Save View 8
view_save_view_9 | Enregistrer la vue 9 | Save View 9
view_load_view_1 | Aller à la vue 1 | Load View 1
view_load_view_2 | Aller à la vue 2 | Load View 2
view_load_view_3 | Aller à la vue 3 | Load View 3
view_load_view_4 | Aller à la vue 4 | Load View 4
view_load_view_5 | Aller à la vue 5 | Load View 5
view_load_view_6 | Aller à la vue 6 | Load View 6
view_load_view_7 | Aller à la vue 7 | Load View 7
view_load_view_8 | Aller à la vue 8 | Load View 8
view_load_view_9 | Aller à la vue 9 | Load View 9
# RemoteRigidEntityController | Objets télécommandés | |
# server_renderer | Divers | |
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
