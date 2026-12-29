; Installeur Windows de Helm (Inno Setup 6). Compilé par build\package.ps1, qui prépare d'abord dist\Helm.
; Installation pour l'utilisateur seul (pas de droits administrateur) dans %LOCALAPPDATA%\Programs\Helm.

#ifndef AppVer
  #define AppVer "6.12.1"
#endif
; L'extension de navigateur que lit « Mon hangar » (la même que dans src\main\services\hangar.js)
#define Xplorer "bhkgemjdepodofcnmekdobmmbifemhkc"
; Le dossier en ligne des packs (le même que dans src\main\services\paquet.js)
#define Packs "1uTJ_nX2Bs7hcf8kUU3EtirH0CMGFKFHi"
; Tailles en Mo, mesurées par package.ps1
#include "tailles.iss"
#ifdef ESSAI
  #define Dossier "..\build\essai"
#else
  #define Dossier "..\dist\Helm"
#endif
; Tes données. Un essai de désinstallation (/DESSAI /DDONNEES=dossier) travaille sur un faux dossier
#ifndef DONNEES
  #define DONNEES "{userappdata}\helm-panel"
  #define SansDesinst
#endif

[Setup]
#ifdef ESSAI
AppId=HelmEssai
#ifdef SansDesinst
Uninstallable=no
#endif
#else
AppId={{6B1E4F2A-93C7-4D85-A0E1-5C2F7B9D3E48}
#endif
AppName=Helm
AppVersion={#AppVer}
AppVerName=Helm {#AppVer}
AppPublisher=Helm (usage perso)
AppComments=Tableau de bord tactile pour Star Citizen. Projet indépendant, ni approuvé ni soutenu par RSI ou Cloud Imperium Games.
DefaultDirName={autopf}\Helm
DisableProgramGroupPage=yes
PrivilegesRequired=lowest
OutputDir=..\dist
OutputBaseFilename=Helm-Setup-{#AppVer}
SetupIconFile=icon.ico
UninstallDisplayIcon={app}\Helm.exe
UninstallDisplayName=Helm
Compression=lzma2/max
SolidCompression=yes
WizardStyle=modern
WizardSizePercent=150,140
ShowComponentSizes=no
AlwaysShowComponentsList=yes
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
MinVersion=10.0
CloseApplications=yes
RestartApplications=no

[Languages]
Name: "fr"; MessagesFile: "compiler:Languages\French.isl"

[Messages]
fr.NoUninstallWarningTitle=Modules décochés
fr.NoUninstallWarning=Ces modules étaient dans Helm, et tu les as décochés :%n%n%1%n%nIls disparaissent de Helm. Leurs gros fichiers déjà téléchargés restent sur le disque : tu les retrouves en recochant.%n%nContinuer ?

[Types]
Name: "depart"; Description: "Choix de départ"
Name: "perso"; Description: "Choix personnalisé"; Flags: iscustom

[Components]
; Modules : ce qui n'est pas coché n'apparaît pas dans Helm (pour changer d'avis : relancer l'installeur ; voix, écoute et IA locale aussi dans Réglages).
; Les phrases d'Iris, les épisodes de la radio et VB-CABLE sont téléchargés ici. Les autres gros fichiers le sont par Helm à son premier lancement, avec la progression à l'écran.
; Une ligne ajoutée ici a sa description et ses tailles dans Fiche(), plus bas, dans le même ordre.
Name: "helm"; Description: "Helm, le tableau de bord"; Types: depart perso; Flags: fixed
Name: "iris"; Description: "Iris, l'assistante"; Types: depart; Flags: checkablealone
Name: "iris\voix"; Description: "Voix naturelle"; Types: depart; Flags: checkablealone
Name: "iris\voix\phrases"; Description: "Phrases enregistrées"; Types: depart
Name: "iris\ecoute"; Description: "Écoute permanente"; Types: depart
Name: "iris\ia"; Description: "IA locale"; Types: depart
Name: "iris\externe"; Description: "Iris dans Discord"; Types: depart
Name: "tete"; Description: "Suivi de la tête"; Types: depart
Name: "hangar"; Description: "Mon hangar"; Types: depart
Name: "tablette"; Description: "Helm sur tablette"; Types: depart
Name: "liens"; Description: "Connexions"; Types: depart
Name: "liens\discord"; Description: "Discord"; Types: depart
Name: "liens\spotify"; Description: "Spotify"; Types: depart; Flags: checkablealone
Name: "liens\spotify\radio"; Description: "Radio Fréquence Orbite"; Types: depart
Name: "windows"; Description: "Windows"; Types: depart
Name: "windows\demarrage"; Description: "Lancer Helm au démarrage"; Types: depart
Name: "windows\bureau"; Description: "Raccourci sur le Bureau"; Types: depart

[InstallDelete]
; Une mise à jour remplace l'application entière (aucun fichier périmé). Tes réglages sont ailleurs (%APPDATA%\helm-panel).
Type: filesandordirs; Name: "{app}\resources\app"
; Raccourci de démo posé par les versions 6.0 et d'avant : l'application installée n'a plus de démo
Type: files; Name: "{autoprograms}\Helm (démo sans le jeu).lnk"

[Files]
Source: "{#Dossier}\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs
; Les phrases d'Iris, que l'installeur vient de télécharger. À la désinstallation, elles suivent les autres données (cases de la fin)
Source: "{tmp}\Phrases_Iris.zip"; DestDir: "{#DONNEES}\phrases"; DestName: "phrases.zip"; Flags: external ignoreversion uninsneveruninstall; Check: PhrasesVenues
; Les épisodes de la radio, pareil. Helm déballe ce zip à son premier lancement (services\radio.js)
Source: "{tmp}\Frequence_Orbite.zip"; DestDir: "{#DONNEES}\radio"; DestName: "pack.zip"; Flags: external ignoreversion uninsneveruninstall; Check: RadioVenue

[INI]
; Lu puis effacé par Helm au premier lancement, qui règle alors lui-même le démarrage avec Windows
Filename: "{app}\helm-install.ini"; Section: "install"; Key: "startWithWindows"; String: "1"; Components: windows\demarrage
Filename: "{app}\helm-install.ini"; Section: "modules"; Key: "iris"; String: "1"; Components: iris
Filename: "{app}\helm-install.ini"; Section: "modules"; Key: "iris"; String: "0"; Components: not iris
Filename: "{app}\helm-install.ini"; Section: "modules"; Key: "voice"; String: "1"; Components: iris\voix
Filename: "{app}\helm-install.ini"; Section: "modules"; Key: "voice"; String: "0"; Components: not iris\voix
Filename: "{app}\helm-install.ini"; Section: "modules"; Key: "phrases"; String: "1"; Components: iris\voix\phrases
Filename: "{app}\helm-install.ini"; Section: "modules"; Key: "phrases"; String: "0"; Components: not iris\voix\phrases
Filename: "{app}\helm-install.ini"; Section: "modules"; Key: "ear"; String: "1"; Components: iris\ecoute
Filename: "{app}\helm-install.ini"; Section: "modules"; Key: "ear"; String: "0"; Components: not iris\ecoute
Filename: "{app}\helm-install.ini"; Section: "modules"; Key: "ai"; String: "1"; Components: iris\ia
Filename: "{app}\helm-install.ini"; Section: "modules"; Key: "ai"; String: "0"; Components: not iris\ia
Filename: "{app}\helm-install.ini"; Section: "modules"; Key: "externe"; String: "1"; Components: iris\externe
Filename: "{app}\helm-install.ini"; Section: "modules"; Key: "externe"; String: "0"; Components: not iris\externe
Filename: "{app}\helm-install.ini"; Section: "modules"; Key: "head"; String: "1"; Components: tete
Filename: "{app}\helm-install.ini"; Section: "modules"; Key: "head"; String: "0"; Components: not tete
Filename: "{app}\helm-install.ini"; Section: "modules"; Key: "discord"; String: "1"; Components: liens\discord
Filename: "{app}\helm-install.ini"; Section: "modules"; Key: "discord"; String: "0"; Components: not liens\discord
Filename: "{app}\helm-install.ini"; Section: "modules"; Key: "spotify"; String: "1"; Components: liens\spotify
Filename: "{app}\helm-install.ini"; Section: "modules"; Key: "spotify"; String: "0"; Components: not liens\spotify
Filename: "{app}\helm-install.ini"; Section: "modules"; Key: "radio"; String: "1"; Components: liens\spotify\radio
Filename: "{app}\helm-install.ini"; Section: "modules"; Key: "radio"; String: "0"; Components: not liens\spotify\radio
Filename: "{app}\helm-install.ini"; Section: "modules"; Key: "hangar"; String: "1"; Components: hangar
Filename: "{app}\helm-install.ini"; Section: "modules"; Key: "hangar"; String: "0"; Components: not hangar
Filename: "{app}\helm-install.ini"; Section: "modules"; Key: "tablette"; String: "1"; Components: tablette
Filename: "{app}\helm-install.ini"; Section: "modules"; Key: "tablette"; String: "0"; Components: not tablette

#ifndef ESSAI
[Icons]
; AppUserModelID = celui de Helm (app.setAppUserModelId) : la barre des tâches affiche « Helm » et son icône
Name: "{autoprograms}\Helm"; Filename: "{app}\Helm.exe"; Comment: "Tableau de bord tactile pour Star Citizen"; AppUserModelID: "local.helm.panel"
Name: "{autodesktop}\Helm"; Filename: "{app}\Helm.exe"; Components: windows\bureau

#endif

[Run]
; La dernière page : une case par chose qui reste à faire, cochée. Un essai (ESSAI) montre les cases sans rien lancer.
#ifdef ESSAI
  #define FCable "{sys}\whoami.exe"
  #define FSite FCable
  #define FXplorer FCable
  #define FHelm FCable
#else
  #define FCable "{tmp}\vbcable\VBCABLE_Setup_x64.exe"
  #define FSite "https://vb-audio.com/Cable/"
  #define FXplorer "https://chromewebstore.google.com/detail/" + Xplorer
  #define FHelm "{app}\Helm.exe"
#endif
; VB-CABLE d'abord : Helm le trouve en s'ouvrant. {tmp} disparaît avec l'installeur, qui attend donc qu'il ait fini
Filename: "{#FCable}"; Description: "Installer VB-CABLE, le câble audio d'Iris dans Discord (accord de l'administrateur, puis PC à redémarrer)"; Flags: shellexec waituntilterminated postinstall skipifsilent; Check: CableVenu
Filename: "{#FSite}"; Description: "Ouvrir la page de VB-CABLE : il n'a pas pu être téléchargé, il est à prendre là"; Flags: shellexec nowait postinstall skipifsilent; Check: CableRate
Filename: "{#FXplorer}"; Description: "Ouvrir la page de Hangar XPLORer, l'extension de Mon hangar (un clic sur « Ajouter »)"; Flags: shellexec nowait postinstall skipifsilent; Components: hangar; Check: SansXplorer
Filename: "{#FHelm}"; Description: "Lancer Helm maintenant"; Flags: nowait postinstall skipifsilent

[Code]
// ---------------------------------------------------------------- page des modules : arbre à gauche, fiche à droite
// La liste d'Inno ne se plie pas. Elle reste cachée, avec le vrai choix ; Arbre en montre les lignes dépliées, et des flèches les plient
var
  Cadre, Fond: TPanel; // le bord gris et le blanc : l'arbre est dedans, sans bord, avec une marge à gauche pour les flèches
  Arbre: TNewCheckListBox;
  Fleches: array of TNewStaticText; // une par ligne d'Inno, nil sans rien dessous
  Plie: array of Boolean;
  Rang: array of Integer; // ligne de l'arbre -> ligne d'Inno
  Choisi: Integer; // la ligne d'Inno dont la fiche est montrée
  FTitre, FTexte, FTailles, FTotal: TNewStaticText;
  BDepart: TNewButton;
  AncienClic: TNotifyEvent;
  Telecharge, TelePhrases, TeleRadio: TDownloadWizardPage;
  Cable, Hangar, DiscordAvant: Boolean; // déjà sur ce PC : un câble audio virtuel, l'extension ; Discord coché avant le dernier clic
  EtatCable, EtatPhrases, EtatRadio, NoteI: Integer; // 1 = téléchargé, 2 = raté
  Note: String;

const L_EXTERNE = 6; L_HANGAR = 8; L_DISCORD = 11;

// Un câble audio virtuel est là : VB-CABLE ou VoiceMeeter (ils se rangent sous « VB:… » dans la liste des programmes)
function CableDans(Racine: Integer): Boolean;
var L: TArrayOfString; I: Integer;
begin
  Result := False;
  if RegGetSubkeyNames(Racine, 'SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall', L) then
    for I := 0 to GetArrayLength(L) - 1 do if (Pos('VB:VBCABLE', L[I]) = 1) or (Pos('VB:Voicemeeter', L[I]) = 1) then Result := True;
end;
function AvecCable: Boolean;
begin
  Result := CableDans(HKLM32) or CableDans(HKLM64) or FileExists(ExpandConstant('{sys}\drivers\vbaudio_cable64_win10.sys')) or FileExists(ExpandConstant('{sys}\drivers\vbaudio_cable64_win7.sys'));
end;

// L'extension est posée dans un navigateur : son dossier y est ou n'y est pas, rien n'est ouvert ni lu
function DansNavigateur(Nav: String): Boolean;
var F: TFindRec; D: String;
begin
  Result := False; D := ExpandConstant('{localappdata}\') + Nav + '\User Data\';
  if FindFirst(D + '*', F) then try
    repeat if (F.Attributes and FILE_ATTRIBUTE_DIRECTORY <> 0) and DirExists(D + F.Name + '\Extensions\{#Xplorer}') then Result := True; until Result or not FindNext(F);
  finally FindClose(F); end;
end;
function AvecXplorer: Boolean;
begin
  Result := DansNavigateur('Google\Chrome') or DansNavigateur('Microsoft\Edge') or DansNavigateur('BraveSoftware\Brave-Browser') or DansNavigateur('Vivaldi');
end;

function CableVenu: Boolean; begin Result := EtatCable = 1; end;
function CableRate: Boolean; begin Result := EtatCable = 2; end;
function PhrasesVenues: Boolean; begin Result := EtatPhrases = 1; end;
function RadioVenue: Boolean; begin Result := EtatRadio = 1; end;
function SansXplorer: Boolean; begin Result := not Hangar; end;

function Taille(Mo: Integer): String;
begin
  if Mo >= 1000 then Result := Format('%d,%d Go', [Mo * 10 div 1024 div 10, Mo * 10 div 1024 mod 10])
  else if Mo < 1 then Result := 'moins de 1 Mo'
  else Result := IntToStr(Mo) + ' Mo';
end;

// Une ligne de l'arbre : son texte, ce qui se télécharge (Mo) et ce que ça prend sur le disque (Mo)
procedure Fiche(I: Integer; var Nom, Texte: String; var Dl, Disque: Integer);
begin
  Dl := 0; Disque := 0; Nom := ''; Texte := '';
  case I of
    0: begin Nom := 'helm'; Disque := {#MoHelm}; Texte := 'Les écrans PC, BORD, LOGISTIQUE et TOUCHES, le lien avec le jeu et les réglages. Toujours installé.' + #13#10#13#10 + 'Dedans : les voix de référence d''Iris et des stations, ses réactions jouées et les sons ({#VoixMo} Mo).'; end;
    1: begin Nom := 'iris'; Texte := 'Elle commente ton vol, te prévient et répond. Seule, elle parle avec la voix de Windows et ses phrases écrites. Déplie-la avec sa flèche : dessous, il y a sa vraie voix, ses oreilles et la conversation.' + #13#10#13#10 + 'Décochée, elle est coupée. Tu peux la rallumer dans Réglages.'; end;
    2: begin Nom := 'iris\voix'; Dl := 5530; Disque := {#MoVoix}; Texte := 'La vraie voix d''Iris et des stations (Qwen3-TTS), calculée sur ton PC, sans connexion. Demande une carte NVIDIA.' + #13#10#13#10 + 'Les phrases déjà dites sont gardées : jusqu''à 600 Mo de plus.'; end;
    3: begin Nom := 'iris\voix\phrases'; Dl := {#MoPhrases}; Disque := {#MoPhrases}; Texte := '{#NbPhrases} phrases d''Iris, des stations et de la voix système, déjà enregistrées. Elles partent tout de suite, et la carte graphique reste au jeu. Téléchargées ici, pendant l''installation.' + #13#10#13#10 + 'Sans ce module, ton PC les fabrique lui-même, une par une, quand il est libre.'; end;
    4: begin Nom := 'iris\ecoute'; Dl := 1440; Disque := {#MoEcoute}; Texte := 'Iris t''entend et obéit à la voix (Whisper), sur ton PC. Le son n''est pas gardé.' + #13#10#13#10 + 'Sans ce module, l''écoute de Windows prend le relais.'; end;
    5: begin Nom := 'iris\ia'; Dl := 8900; Disque := {#MoIa}; Texte := 'Des conversations libres avec Iris (Mistral NeMo), sur ton PC. Elle ne touche jamais aux commandes du jeu toute seule.' + #13#10#13#10 + 'Sans ce module, elle garde ses phrases écrites.'; end;
    6: begin Nom := 'iris\externe'; Texte := 'Tes équipiers entendent Iris, la radio et ta musique dans ton salon vocal, et peuvent lui parler. Ils ne peuvent rien commander.' + #13#10#13#10 + 'Demande le module Discord et un câble audio virtuel, VB-CABLE : téléchargé ici, il s''installe à la fin (accord de l''administrateur, puis PC à redémarrer).' + #13#10#13#10 + 'VB-CABLE vient de www.vb-cable.com. C''est un donationware : toutes les participations sont les bienvenues.'; if Cable then Texte := 'Tes équipiers entendent Iris, la radio et ta musique dans ton salon vocal, et peuvent lui parler. Ils ne peuvent rien commander.' + #13#10#13#10 + 'Demande le module Discord. Le câble audio virtuel qu''il lui faut est déjà sur ce PC.' else Dl := 2; end;
    7: begin Nom := 'tete'; Texte := 'La vue du jeu suit ta tête, avec un clip infrarouge ou une webcam. Le jeu le voit comme un TrackIR.'; end;
    8: begin Nom := 'hangar'; Texte := 'Tes vaisseaux du site RSI en 3D, leur valeur, et ceux que le jeu te prête en attendant.' + #13#10#13#10 + 'Demande l''extension gratuite Star Citizen Hangar XPLORer dans Chrome, Edge, Brave ou Vivaldi : sa page s''ouvre à la fin de l''installation, un clic sur « Ajouter ». L''écran HANGAR t''explique la suite. Helm lit seulement le fichier que tu exportes.'; if Hangar then Texte := 'Tes vaisseaux du site RSI en 3D, leur valeur, et ceux que le jeu te prête en attendant.' + #13#10#13#10 + 'L''extension Hangar XPLORer est déjà dans ton navigateur : l''écran HANGAR t''explique la suite. Helm lit seulement le fichier que tu exportes.'; end;
    9: begin Nom := 'tablette'; Texte := 'Le même tableau de bord dans le navigateur d''une tablette, sur ton réseau à toi. Rien à installer sur la tablette.' + #13#10#13#10 + 'Coupé au départ : ça s''allume dans Réglages, Tablette, et chaque appareil s''autorise avec un QR code. Windows demandera alors s''il laisse passer Helm sur le réseau.'; end;
    10: begin Nom := 'liens'; Texte := 'Les applications que Helm pilote à côté du jeu.'; end;
    11: begin Nom := 'liens\discord'; Texte := 'Salon vocal, micro, son, partage d''écran et chat, depuis Helm. Il faut relier ton compte une fois.'; end;
    12: begin Nom := 'liens\spotify'; Texte := 'Lecteur, playlists et commandes à la voix. Il faut un compte Premium.'; end;
    13: begin Nom := 'liens\spotify\radio'; Dl := {#MoRadioZip}; Disque := {#MoRadio}; Texte := 'La radio de bord : {#NbRadio} épisodes enregistrés (flashs, fausses pubs, chroniques), glissés entre deux chansons.' + #13#10#13#10 + 'Jamais en combat ni en approche.'; end;
    14: begin Nom := 'windows'; Texte := 'La façon dont Helm s''ouvre.'; end;
    15: begin Nom := 'windows\demarrage'; Texte := 'Helm s''ouvre avec Windows, sur l''écran tactile. Se change aussi dans Réglages.'; end;
    16: begin Nom := 'windows\bureau'; Texte := 'Une icône Helm sur le Bureau.'; end;
  end;
end;

// Déjà là (mise à jour) : Helm ne le retélécharge pas
function Deja(I: Integer): Boolean;
var D: String;
begin
  D := ExpandConstant('{#DONNEES}\');
  case I of
    2: Result := FileExists(D + 'voix-ia\python\python.exe') and DirExists(D + 'voix-ia\modele');
    3: Result := FileExists(D + 'phrases\phrases.zip');
    4: Result := FileExists(D + 'stt\ggml-large-v3-turbo-q5_0.bin');
    5: Result := DirExists(D + 'ia');
    13: Result := FileExists(D + 'radio\episodes.json');
  else Result := False;
  end;
end;

procedure MontrerFiche;
var I, Dl, Disque, SDl, SDisque, SNeuf: Integer; Nom, Texte: String; Libre, Tout: Int64;
begin
  SDl := 0; SDisque := 0; SNeuf := 0;
  for I := 0 to WizardForm.ComponentsList.Items.Count - 1 do begin
    Fiche(I, Nom, Texte, Dl, Disque);
    if WizardForm.ComponentsList.Checked[I] then begin if not Deja(I) then begin SDl := SDl + Dl; SNeuf := SNeuf + Disque; end; SDisque := SDisque + Disque; end;
  end;
  I := Choisi;
  Fiche(I, Nom, Texte, Dl, Disque);
  FTitre.Caption := WizardForm.ComponentsList.ItemCaption[I];
  if (Note <> '') and (I = NoteI) then Texte := Note + #13#10#13#10 + Texte;
  FTexte.Caption := Texte;
  if (Dl = 0) and (Disque = 0) then Nom := 'Rien à télécharger, compris dans Helm.'
  else begin
    if Deja(I) then Nom := 'Déjà sur ce PC, rien à retélécharger' else if Dl = 0 then Nom := 'À télécharger : rien' else Nom := 'À télécharger : ' + Taille(Dl);
    if Disque > 0 then Nom := Nom + #13#10 + 'Une fois installé : ' + Taille(Disque);
  end;
  FTailles.Caption := Nom;
  Nom := 'Ton choix en tout : ' + Taille(SDl) + ' à télécharger, ' + Taille(SDisque) + ' sur le disque.';
  if SDl = 0 then Nom := 'Ton choix en tout : rien à télécharger, ' + Taille(SDisque) + ' sur le disque.';
  if GetSpaceOnDisk64(ExpandConstant('{userappdata}'), Libre, Tout) then begin
    Nom := Nom + ' Libre : ' + Taille(Integer(Libre div 1048576)) + '.';
    if Libre div 1048576 < SNeuf then Nom := Nom + ' Pas assez de place.';
  end;
  FTotal.Caption := Nom;
end;

function ADesLignes(I: Integer): Boolean;
begin
  Result := False;
  with WizardForm.ComponentsList do if I < Items.Count - 1 then Result := ItemLevel[I + 1] > ItemLevel[I];
end;
// Ligne pliée : combien de cases cochées dessous
function Compte(I: Integer): String;
var K, N, T: Integer;
begin
  N := 0; T := 0;
  with WizardForm.ComponentsList do
    for K := I + 1 to Items.Count - 1 do begin
      if ItemLevel[K] <= ItemLevel[I] then Break;
      T := T + 1; if Checked[K] then N := N + 1;
    end;
  Result := Format('  (%d sur %d)', [N, T]);
end;
procedure DessineArbre;
var I, R, Y, H, Sous, Haut: Integer; T: String;
begin
  SendMessage(Arbre.Handle, $000B, 0, 0); // WM_SETREDRAW : pas de clignotement pendant qu'on la refait
  Arbre.Items.Clear; SetArrayLength(Rang, 0); Sous := 99;
  with WizardForm.ComponentsList do
    for I := 0 to Items.Count - 1 do if ItemLevel[I] <= Sous then begin
      Sous := 99; T := ItemCaption[I];
      if ADesLignes(I) then if Plie[I] then begin Sous := ItemLevel[I]; T := T + Compte(I); end;
      R := Arbre.AddCheckBox(T, '', ItemLevel[I], Checked[I], ItemEnabled[I], ADesLignes(I), False, nil);
      SetArrayLength(Rang, R + 1); Rang[R] := I;
    end;
  for R := 0 to GetArrayLength(Rang) - 1 do if Arbre.Checked[R] <> WizardForm.ComponentsList.Checked[Rang[R]] then Arbre.Checked[R] := not Arbre.Checked[R];
  // La ligne choisie vient d'être pliée : c'est celle du dessus qui prend le relais
  Y := 0; for R := 0 to GetArrayLength(Rang) - 1 do if Rang[R] <= Choisi then Y := R;
  Arbre.ItemIndex := Y; Choisi := Rang[Y];
  SendMessage(Arbre.Handle, $000B, 1, 0); Arbre.Repaint;
  for I := 0 to GetArrayLength(Fleches) - 1 do if Fleches[I] <> nil then Fleches[I].Visible := False;
  Y := Arbre.Top; Haut := SendMessage(Arbre.Handle, $018E, 0, 0); // LB_GETTOPINDEX
  for R := 0 to GetArrayLength(Rang) - 1 do begin
    I := Rang[R]; H := SendMessage(Arbre.Handle, $01A1, R, 0); // LB_GETITEMHEIGHT
    if (Fleches[I] <> nil) and (R >= Haut) then begin
      if Plie[I] then Fleches[I].Caption := '▶' else Fleches[I].Caption := '▼';
      Fleches[I].SetBounds(ScaleX(4 + 17 * WizardForm.ComponentsList.ItemLevel[I]), Y + ScaleY(1), ScaleX(12), H - ScaleY(1));
      Fleches[I].Visible := Y + H <= Arbre.Top + Arbre.Height; Fleches[I].BringToFront;
    end;
    if R >= Haut then Y := Y + H;
  end;
end;
procedure Bascule(I: Integer);
begin
  Plie[I] := not Plie[I]; DessineArbre; MontrerFiche;
end;
procedure ClicFleche(Sender: TObject);
var I: Integer;
begin
  for I := 0 to GetArrayLength(Fleches) - 1 do if Fleches[I] = Sender then begin Bascule(I); WizardForm.ActiveControl := Arbre; Arbre.Invalidate; Exit; end;
end;
// Au clavier : flèche droite pour déplier, flèche gauche pour plier
procedure ToucheArbre(Sender: TObject; var Key: Word; Shift: TShiftState);
begin
  if ((Key = 37) or (Key = 39)) and ADesLignes(Choisi) then if Plie[Choisi] = (Key = 39) then Bascule(Choisi);
  if (Key = 37) or (Key = 39) then Key := 0;
end;
procedure ClicLigne(Sender: TObject);
begin
  if Arbre.ItemIndex >= 0 then Choisi := Rang[Arbre.ItemIndex];
  MontrerFiche;
end;
// « Iris dans Discord » ne marche pas sans Discord : cocher l'un coche l'autre, décocher Discord décoche les deux. Une ligne le dit
procedure ClicCase(Sender: TObject);
begin
  if Arbre.ItemIndex >= 0 then Choisi := Rang[Arbre.ItemIndex];
  // La case passe d'abord dans la liste d'Inno, avec ce qu'il y a dessous, comme un clic dans la sienne
  with WizardForm.ComponentsList do if State[Choisi] = cbChecked then CheckItem(Choisi, coUncheck) else CheckItem(Choisi, coCheckWithChildren);
  if AncienClic <> nil then AncienClic(WizardForm.ComponentsList);
  Note := '';
  with WizardForm.ComponentsList do begin
    if Checked[L_EXTERNE] and not Checked[L_DISCORD] then begin
      NoteI := Choisi;
      if DiscordAvant then begin WizardSelectComponents('!iris\externe'); Note := '« Iris dans Discord » est décoché aussi : il a besoin de Discord.'; end
      else begin WizardSelectComponents('liens\discord'); Note := '« Discord » est coché aussi : Iris dans Discord en a besoin.'; end;
    end;
    DiscordAvant := Checked[L_DISCORD];
  end;
  DessineArbre; MontrerFiche;
end;
procedure ClicDepart(Sender: TObject);
begin
  WizardForm.TypesCombo.ItemIndex := 0;
  WizardForm.TypesCombo.OnChange(WizardForm.TypesCombo);
  Note := ''; DiscordAvant := WizardForm.ComponentsList.Checked[L_DISCORD];
  DessineArbre; MontrerFiche;
end;

function Texte(X, Y, L, H: Integer): TNewStaticText;
begin
  Result := TNewStaticText.Create(WizardForm);
  Result.Parent := WizardForm.SelectComponentsPage;
  Result.AutoSize := False; Result.WordWrap := True;
  Result.SetBounds(X, Y, L, H);
end;

// Mise à jour depuis la version 6.0.0, qui avait des cases simples : ce qui était décoché le reste
procedure ReprendreAncienChoix;
var Cle, V: String;
begin
  Cle := 'Software\Microsoft\Windows\CurrentVersion\Uninstall\' + '{6B1E4F2A-93C7-4D85-A0E1-5C2F7B9D3E48}_is1';
  if RegValueExists(HKCU, Cle, 'Inno Setup: Selected Components') then Exit;
  if not RegQueryStringValue(HKCU, Cle, 'Inno Setup: Deselected Tasks', V) then Exit;
  V := ',' + V + ',';
  if Pos(',mod_head,', V) > 0 then WizardSelectComponents('!tete');
  if Pos(',mod_voice,', V) > 0 then WizardSelectComponents('!iris\voix');
  if Pos(',mod_ear,', V) > 0 then WizardSelectComponents('!iris\ecoute');
  if Pos(',localai,', V) > 0 then WizardSelectComponents('!iris\ia');
  if Pos(',mod_discord,', V) > 0 then WizardSelectComponents('!liens\discord,!iris\externe');
  if Pos(',mod_spotify,', V) > 0 then WizardSelectComponents('!liens\spotify');
  if Pos(',autostart,', V) > 0 then WizardSelectComponents('!windows\demarrage');
  if Pos(',desktopicon,', V) > 0 then WizardSelectComponents('!windows\bureau');
end;

// Mise à jour depuis une version sans la tablette, ou sans les phrases enregistrées : Inno reprend l'ancien choix et laisserait la
// nouvelle ligne décochée. Elle est cochée, comme pour une première installation (le partage de la tablette, lui, reste coupé tant
// qu'on ne l'allume pas). Les phrases seulement avec la voix naturelle : les cocher la cocherait aussi
procedure ProposerNouveautes;
var V: String; P: Int64;
begin
  if RegQueryStringValue(HKCU, 'Software\Microsoft\Windows\CurrentVersion\Uninstall\' + '{6B1E4F2A-93C7-4D85-A0E1-5C2F7B9D3E48}_is1', 'DisplayVersion', V) then
    if StrToVersion(V, P) then begin
      if ComparePackedVersion(P, PackVersionComponents(6, 5, 0, 0)) < 0 then WizardSelectComponents('tablette');
      if (ComparePackedVersion(P, PackVersionComponents(6, 12, 0, 0)) < 0) and WizardIsComponentSelected('iris\voix') then WizardSelectComponents('iris\voix\phrases');
    end;
end;

// Mise en page faite à l'ouverture de la page : la fenêtre a alors sa taille définitive
procedure Placer;
var G, X, L, Bas: Integer;
begin
  with WizardForm do begin
    G := ComponentsList.Top; if TypesCombo.Top < G then G := TypesCombo.Top;
    L := SelectComponentsPage.ClientWidth; Bas := SelectComponentsPage.ClientHeight - ScaleY(40);
    X := L * 48 div 100 + ScaleX(20);
    ComponentsList.SetBounds(0, G, L * 48 div 100, Bas - G);
  end;
  Cadre.SetBounds(0, G, L * 48 div 100, Bas - G); Fond.SetBounds(1, 1, Cadre.Width - 2, Cadre.Height - 2);
  Arbre.SetBounds(ScaleX(16), ScaleY(2), Fond.Width - ScaleX(16), Fond.Height - ScaleY(4));
  FTitre.SetBounds(X, G, L - X, ScaleY(20));
  FTexte.SetBounds(X, G + ScaleY(28), L - X, Bas - G - ScaleY(28 + 46));
  FTailles.SetBounds(X, Bas - ScaleY(40), L - X, ScaleY(40));
  FTotal.SetBounds(0, Bas + ScaleY(10), L, ScaleY(30));
end;

function Panneau(Dans: TWinControl; Couleur: TColor): TPanel;
begin
  Result := TPanel.Create(WizardForm); Result.Parent := Dans;
  Result.BevelOuter := bvNone; Result.ParentBackground := False; Result.Color := Couleur;
end;
procedure CreerArbre;
var I: Integer;
begin
  Cadre := Panneau(WizardForm.SelectComponentsPage, $908782); Fond := Panneau(Cadre, clWindow);
  Arbre := TNewCheckListBox.Create(WizardForm);
  Arbre.Parent := Fond; Arbre.BorderStyle := bsNone; Arbre.Offset := WizardForm.ComponentsList.Offset;
  Arbre.OnClickCheck := @ClicCase; Arbre.OnClick := @ClicLigne; Arbre.OnKeyDown := @ToucheArbre;
  SetArrayLength(Fleches, WizardForm.ComponentsList.Items.Count); SetArrayLength(Plie, WizardForm.ComponentsList.Items.Count);
  for I := 0 to GetArrayLength(Fleches) - 1 do begin
    Plie[I] := True; Fleches[I] := nil;
    if ADesLignes(I) then begin
      Fleches[I] := TNewStaticText.Create(WizardForm);
      Fleches[I].Parent := Fond; Fleches[I].AutoSize := False; Fleches[I].Color := clWindow;
      Fleches[I].Font.Name := 'Segoe UI Symbol'; Fleches[I].Font.Size := 7; Fleches[I].Cursor := crHand; Fleches[I].Visible := False;
      Fleches[I].OnClick := @ClicFleche; Fleches[I].OnDblClick := @ClicFleche;
    end;
  end;
end;

procedure InitializeWizard;
begin
  with WizardForm do begin
    SelectComponentsLabel.Caption := 'Coche ce que tu veux dans Helm. Touche une ligne pour savoir ce qu''elle fait, sa flèche pour la déplier.';
    TypesCombo.Visible := False; ComponentsDiskSpaceLabel.Visible := False;
    ComponentsList.Anchors := [akLeft, akTop]; ComponentsList.Visible := False;
    AncienClic := ComponentsList.OnClickCheck;
  end;
  CreerArbre;
  FTitre := Texte(0, 0, 10, 10); FTitre.Font.Style := [fsBold]; FTitre.Font.Size := FTitre.Font.Size + 1;
  FTexte := Texte(0, 0, 10, 10); FTailles := Texte(0, 0, 10, 10); FTailles.Font.Style := [fsBold]; FTotal := Texte(0, 0, 10, 10);
  BDepart := TNewButton.Create(WizardForm);
  BDepart.Parent := WizardForm; BDepart.Caption := 'Choix de départ'; BDepart.OnClick := @ClicDepart; BDepart.Visible := False;
  BDepart.SetBounds(ScaleX(12), WizardForm.CancelButton.Top, ScaleX(120), WizardForm.CancelButton.Height);
  BDepart.Anchors := [akLeft, akBottom];
  Cable := AvecCable; Hangar := AvecXplorer;
#ifdef ESSAI
  if ExpandConstant('{param:xplorer|vrai}') = 'non' then Hangar := False;
#endif
  Telecharge := CreateDownloadPage('VB-CABLE', 'Téléchargement du câble audio d''Iris dans Discord, depuis www.vb-cable.com', nil);
  TelePhrases := CreateDownloadPage('Phrases d''Iris', 'Téléchargement de ses phrases déjà enregistrées. Avec « Arrêter », l''installation continue, et Helm les prendra à son premier lancement.', nil);
  TeleRadio := CreateDownloadPage('Radio Fréquence Orbite', 'Téléchargement des épisodes. Avec « Arrêter », l''installation continue, et Helm les prendra à son premier lancement.', nil);
  Telecharge.ShowBaseNameInsteadOfUrl := True; TelePhrases.ShowBaseNameInsteadOfUrl := True; TeleRadio.ShowBaseNameInsteadOfUrl := True;
  ReprendreAncienChoix; ProposerNouveautes;
#ifdef ESSAI
  WizardForm.Position := poDesigned; WizardForm.Left := -4000; WizardForm.Top := 100;
#endif
end;

procedure CurPageChanged(Page: Integer);
var H: Integer; Quoi: String;
begin
  BDepart.Visible := Page = wpSelectComponents;
  if Page = wpSelectComponents then begin
    DiscordAvant := WizardForm.ComponentsList.Checked[L_DISCORD];
    Placer; DessineArbre; MontrerFiche;
  end;
  Quoi := '';
  if EtatPhrases = 2 then Quoi := 'Les phrases d''Iris';
  if EtatRadio = 2 then if Quoi = '' then Quoi := 'Les épisodes de la radio' else Quoi := Quoi + ' et les épisodes de la radio';
  if (Page = wpFinished) and (Quoi <> '') then with WizardForm do begin
    if EtatRadio = 2 then Quoi := Quoi + ' n''ont pas pu être téléchargés' else Quoi := Quoi + ' n''ont pas pu être téléchargées';
    FinishedLabel.Caption := FinishedLabel.Caption + #13#10 + Quoi + ' : Helm s''en occupera tout seul à son lancement.';
    H := FinishedLabel.Height; FinishedLabel.AdjustHeight; H := FinishedLabel.Height - H + ScaleY(8); // les cases descendent d'autant
    RunList.SetBounds(RunList.Left, RunList.Top + H, RunList.Width, RunList.Height - H);
  end;
end;

// Les phrases d'Iris et les épisodes de la radio : le dossier en ligne donne l'adresse des deux fichiers de chaque pack, le petit donne
// l'empreinte du gros. Le même pack déjà sur ce PC n'est pas repris. Un échec n'arrête rien : Helm s'en charge à son lancement
// (services\paquet.js)
function Entre(S, Avant, Apres: String): String;
var P: Integer;
begin
  Result := ''; P := Pos(Avant, S); if P = 0 then Exit;
  S := Copy(S, P + Length(Avant), Length(S)); P := Pos(Apres, S); if P > 0 then Result := Copy(S, 1, P - 1);
end;
// Dans la page du dossier : id="entry-XXXX" … flip-entry-title">nom du fichier<
function Lien(Page, Nom: String): String;
var P: Integer; Id: String;
begin
  Result := ''; P := Pos('flip-entry-title">' + Nom + '<', Page); if P = 0 then Exit;
  Page := Copy(Page, 1, P); Id := '';
  repeat
    P := Pos('id="entry-', Page); if P > 0 then begin Page := Copy(Page, P + 10, Length(Page)); Id := Copy(Page, 1, Pos('"', Page) - 1); end;
  until P = 0;
  if Id <> '' then Result := 'https://drive.usercontent.google.com/download?id=' + Id + '&export=download&confirm=t';
end;
function Prend(P: TDownloadWizardPage; Url, Nom, Empreinte: String): Boolean;
begin
  P.Clear; P.Add(Url, Nom, Empreinte); P.Download; Result := True;
end;
// Déjà là : les phrases restent en un seul fichier, on compare son empreinte ; la radio est déballée, sa version est dans episodes.json
function PackDeja(Radio: Boolean; Version, Sha: String): Boolean;
var Ici: String; S: AnsiString;
begin
  Ici := ExpandConstant('{#DONNEES}\phrases\phrases.zip');
  if not Radio then Result := FileExists(Ici) and (Lowercase(GetSHA256OfFile(Ici)) = Sha)
  else Result := (Version <> '') and LoadStringFromFile(ExpandConstant('{#DONNEES}\radio\episodes.json'), S) and (Pos('"version":"' + Version + '"', String(S)) > 0);
end;
// Rend 0 (déjà à jour), 1 (téléchargé) ou 2 (raté)
function PrendrePack(P: TDownloadWizardPage; Radio: Boolean; Quoi, Zip, Version: String): Integer;
var Page, Info: AnsiString; Url, Sha: String;
begin
  Result := 2;
  P.Show;
  try
    try
      Url := 'https://drive.google.com/embeddedfolderview?id={#Packs}';
#ifdef ESSAI
      if ExpandConstant('{param:' + Quoi + '|ok}') = 'coupe' then Url := 'https://127.0.0.1:9/rien';
#endif
      Prend(P, Url, 'dossier.html', '');
      if not LoadStringFromFile(ExpandConstant('{tmp}\dossier.html'), Page) then RaiseException('dossier illisible');
      Url := Lien(String(Page), Version); if Url = '' then RaiseException('pas de version dans le dossier');
      Prend(P, Url, Version, '');
      if not LoadStringFromFile(ExpandConstant('{tmp}\') + Version, Info) then RaiseException('version illisible');
      Sha := Lowercase(Entre(Entre(String(Info), '"sha256"', '}'), '"', '"'));
      if Length(Sha) <> 64 then RaiseException('empreinte absente');
#ifdef ESSAI
      if ExpandConstant('{param:' + Quoi + '|ok}') = 'abime' then Sha := '00' + Copy(Sha, 3, 62);
#endif
      if PackDeja(Radio, Entre(Entre(String(Info), '"version"', ','), '"', '"'), Sha) then begin Result := 0; Log(Quoi + ' : déjà à jour'); end
      else begin
        Url := Lien(String(Page), Zip); if Url = '' then RaiseException('pas de pack dans le dossier');
        Prend(P, Url, Zip, Sha); Result := 1; Log(Quoi + ' : téléchargé');
      end;
    except
      Log(Quoi + ' : ' + GetExceptionMessage);
    end;
  finally P.Hide; end;
end;

// VB-CABLE (1,3 Mo) : téléchargé au moment d'installer, lancé sur la dernière page. Un échec n'arrête rien : la dernière page
// ouvre alors son site. tar.exe est dans Windows depuis 2018 et sait ouvrir un .zip
procedure PrendreCable;
var D: String; Code: Integer;
begin
  EtatCable := 2;
#ifdef ESSAI
  if ExpandConstant('{param:cable|ok}') = 'ok' then EtatCable := 1;
#else
  D := ExpandConstant('{tmp}\vbcable');
  Telecharge.Clear;
  Telecharge.Add('https://download.vb-audio.com/Download_CABLE/VBCABLE_Driver_Pack45.zip', 'vbcable.zip', '');
  Telecharge.Show;
  try
    try
      Telecharge.Download;
      if ForceDirectories(D) and Exec(ExpandConstant('{sys}\tar.exe'), '-xf "' + ExpandConstant('{tmp}\vbcable.zip') + '" -C "' + D + '"', '', SW_HIDE, ewWaitUntilTerminated, Code) and FileExists(D + '\VBCABLE_Setup_x64.exe') then EtatCable := 1;
    except
      Log('VB-CABLE : ' + GetExceptionMessage);
    end;
  finally Telecharge.Hide; end;
#endif
end;

function NextButtonClick(Page: Integer): Boolean;
begin
  Result := True;
  // Installation silencieuse (/COMPONENTS) : personne pour cocher Discord
  if (Page = wpSelectComponents) and WizardIsComponentSelected('iris\externe') and not WizardIsComponentSelected('liens\discord') then WizardSelectComponents('!iris\externe');
  if (Page = wpReady) and not WizardSilent then begin
    EtatCable := 0; EtatPhrases := 0; EtatRadio := 0;
    if WizardIsComponentSelected('iris') and WizardIsComponentSelected('iris\voix') and WizardIsComponentSelected('iris\voix\phrases') then EtatPhrases := PrendrePack(TelePhrases, False, 'phrases', 'Phrases_Iris.zip', 'version-phrases.json');
    if WizardIsComponentSelected('liens\spotify') and WizardIsComponentSelected('liens\spotify\radio') then EtatRadio := PrendrePack(TeleRadio, True, 'radio', 'Frequence_Orbite.zip', 'version.json');
    if WizardIsComponentSelected('iris\externe') and not Cable then PrendreCable;
  end;
end;

// ---------------------------------------------------------------- désinstallation
// Helm ouvert : son programme et ses modèles sont en cours d'usage, rien ne partirait proprement
function HelmOuvert: Boolean;
var F: TFileStream; E: String;
begin
  Result := False; E := ExpandConstant('{app}\Helm.exe');
  if FileExists(E) then try F := TFileStream.Create(E, fmOpenReadWrite or fmShareExclusive); F.Free; except Result := True; end;
end;
function InitializeUninstall: Boolean;
begin
  Result := True;
  while not UninstallSilent and HelmOuvert do
    if MsgBox('Helm est ouvert. Ferme-le avec son bouton QUITTER, attends quelques secondes, puis réessaie.', mbError, MB_RETRYCANCEL) = IDCANCEL then begin Result := False; Exit; end;
end;

function Gros(Nom: String): Boolean; begin Result := (Nom = 'voix-ia') or (Nom = 'stt') or (Nom = 'ia') or (Nom = 'radio') or (Nom = 'phrases'); end;
function Pese(D: String): Int64;
var F: TFindRec;
begin
  Result := 0;
  if FindFirst(D + '\*', F) then try
    repeat
      if (F.Name <> '.') and (F.Name <> '..') then
        if F.Attributes and FILE_ATTRIBUTE_DIRECTORY = 0 then Result := Result + Int64(F.SizeHigh) * 4294967296 + F.SizeLow
        else if F.Attributes and $400 = 0 then Result := Result + Pese(D + '\' + F.Name);
    until not FindNext(F);
  finally FindClose(F); end;
end;
// Vide le dossier de données : les gros fichiers (modèles, radio), le reste (réglages, comptes…), ou les deux. Rien d'autre n'est touché,
// ni le stock de Cargo Stock (%LOCALAPPDATA%\CargoStock), qui est à une autre application
function Vide(D: String; Reglages, Modeles: Boolean): Boolean;
var F: TFindRec;
begin
  Result := True;
  if FindFirst(D + '\*', F) then try
    repeat
      if (F.Name <> '.') and (F.Name <> '..') and ((Gros(F.Name) and Modeles) or (not Gros(F.Name) and Reglages)) then
        if F.Attributes and FILE_ATTRIBUTE_DIRECTORY <> 0 then begin if not DelTree(D + '\' + F.Name, True, True, True) then Result := False; end
        else if not DeleteFile(D + '\' + F.Name) then Result := False;
    until not FindNext(F);
  finally FindClose(F); end;
  if Reglages and Modeles then RemoveDir(D);
end;
// Le démarrage de HWiNFO réglé depuis l'écran PC : des tâches de Windows, qui ne partent qu'avec l'accord de l'administrateur
function TachesHwinfo: Boolean;
var Code: Integer;
begin
#ifdef ESSAI
  Result := False;
#else
  Result := Exec(ExpandConstant('{sys}\schtasks.exe'), '/query /tn "\Helm\HWiNFO"', '', SW_HIDE, ewWaitUntilTerminated, Code) and (Code = 0);
#endif
end;
procedure RetirerTaches;
var Code: Integer;
begin
  ShellExec('runas', ExpandConstant('{sys}\WindowsPowerShell\v1.0\powershell.exe'), '-NoProfile -Command "$s = New-Object -ComObject Schedule.Service; $s.Connect(); $f = $s.GetFolder(''\Helm''); foreach ($t in @($f.GetTasks(1))) { $f.DeleteTask($t.Name, 0) }; $s.GetFolder(''\'').DeleteFolder(''Helm'', 0)"', '', SW_HIDE, ewWaitUntilTerminated, Code);
end;

function Case_(P: TSetupForm; Y: Integer; Titre, Aide: String; Coche: Boolean): TNewCheckBox;
var T: TNewStaticText;
begin
  Result := TNewCheckBox.Create(P); Result.Parent := P; Result.SetBounds(ScaleX(20), Y, P.ClientWidth - ScaleX(40), ScaleY(20)); Result.Caption := Titre; Result.Checked := Coche;
  T := TNewStaticText.Create(P); T.Parent := P; T.AutoSize := False; T.WordWrap := True; T.SetBounds(ScaleX(38), Y + ScaleY(21), P.ClientWidth - ScaleX(58), ScaleY(34)); T.Caption := Aide;
end;
procedure ProposerMenage;
var P: TSetupForm; T: TNewStaticText; B: TNewButton; CReglages, CModeles, CTaches: TNewCheckBox; D: String; Mo: Integer; Taches, Bon: Boolean; Y: Integer;
begin
  D := ExpandConstant('{#DONNEES}'); Taches := TachesHwinfo;
  if not DirExists(D) and not Taches then Exit;
  P := CreateCustomForm();
  try
    P.ClientWidth := ScaleX(500); P.ClientHeight := ScaleY(250); P.Caption := 'Désinstallation de Helm';
    T := TNewStaticText.Create(P); T.Parent := P; T.AutoSize := False; T.WordWrap := True; T.SetBounds(ScaleX(20), ScaleY(16), P.ClientWidth - ScaleX(40), ScaleY(34));
    T.Caption := 'Helm est retiré. Tes données restent sur ce PC, prêtes pour une prochaine installation. Coche ce que tu veux supprimer pour de bon.';
    Y := ScaleY(60);
    if DirExists(D) then begin
      CReglages := Case_(P, Y, 'Supprimer mes réglages et mes données', 'Réglages, touches, stock, hangar, comptes reliés, histoire du personnage, empreinte de voix.', False); Y := Y + ScaleY(64);
      Mo := Integer((Pese(D + '\voix-ia') + Pese(D + '\stt') + Pese(D + '\ia') + Pese(D + '\radio') + Pese(D + '\phrases')) div 1048576);
      if Mo > 0 then begin CModeles := Case_(P, Y, 'Supprimer les modèles d''Iris et la radio (' + Taille(Mo) + ')', 'Sa voix, ses phrases, son écoute, son IA et les épisodes. À télécharger à nouveau si tu réinstalles Helm.', False); Y := Y + ScaleY(64); end;
    end;
    if Taches then begin CTaches := Case_(P, Y, 'Retirer le démarrage de HWiNFO réglé par Helm', 'Windows demande l''accord de l''administrateur. HWiNFO reste installé.', True); Y := Y + ScaleY(64); end;
    B := TNewButton.Create(P); B.Parent := P; B.Caption := 'Terminer'; B.ModalResult := mrOk; B.Default := True;
    B.SetBounds(P.ClientWidth - ScaleX(120), Y, ScaleX(100), ScaleY(26)); P.ClientHeight := Y + ScaleY(42);
#ifdef ESSAI
    P.Position := poDesigned; P.Left := -4000; P.Top := 100;
#else
    P.Position := poScreenCenter;
#endif
    if P.ShowModal <> mrOk then Exit;
    Bon := True;
    if (CReglages <> nil) or (CModeles <> nil) then Bon := Vide(D, (CReglages <> nil) and CReglages.Checked, (CModeles <> nil) and CModeles.Checked);
    if (CTaches <> nil) and CTaches.Checked then RetirerTaches;
#ifndef ESSAI
    if not Bon then MsgBox('Des fichiers sont encore utilisés et n''ont pas pu partir. Ils sont ici, à supprimer après un redémarrage :' + #13#10#13#10 + D, mbInformation, MB_OK);
#endif
  finally P.Free; end;
end;

// À la désinstallation : retire le lancement au démarrage écrit par Helm (nom = son AppUserModelId).
// Les données (%APPDATA%\helm-panel) restent, sauf ce qui est coché à la fin. En silencieux, tout reste.
// Si le pilote TrackIR déclaré aux jeux est celui de Helm, la déclaration est retirée (OpenTrack la
// réécrit vers le sien à son prochain démarrage).
procedure CurUninstallStepChanged(CurUninstallStep: TUninstallStep);
var NpPath, AppFwd: String;
begin
#ifndef ESSAI
  if CurUninstallStep = usUninstall then
  begin
    AppFwd := Lowercase(ExpandConstant('{app}'));
    StringChangeEx(AppFwd, '\', '/', True);
    if RegQueryStringValue(HKCU, 'Software\NaturalPoint\NATURALPOINT\NPClient Location', 'Path', NpPath) then
    begin
      NpPath := Lowercase(NpPath);
      StringChangeEx(NpPath, '\', '/', True);
      if Pos(AppFwd, NpPath) = 1 then
        RegDeleteValue(HKCU, 'Software\NaturalPoint\NATURALPOINT\NPClient Location', 'Path');
    end;
  end;
  if CurUninstallStep = usPostUninstall then
  begin
    RegDeleteValue(HKCU, 'Software\Microsoft\Windows\CurrentVersion\Run', 'local.helm.panel');
    RegDeleteValue(HKCU, 'Software\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved\Run', 'local.helm.panel');
    if not UninstallSilent then ProposerMenage;
  end;
#else
  if CurUninstallStep = usPostUninstall then ProposerMenage;
#endif
end;
