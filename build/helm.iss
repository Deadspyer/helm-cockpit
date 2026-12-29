; Installeur Windows de Helm (Inno Setup 6). Compilé par build\package.ps1, qui prépare d'abord dist\Helm.
; Installation pour l'utilisateur seul (pas de droits administrateur) dans %LOCALAPPDATA%\Programs\Helm.

#ifndef AppVer
  #define AppVer "0.6.27.0"
#endif
; L'extension de navigateur que lit « Mon hangar » (la même que dans src\main\services\hangar.js)
#define Xplorer "bhkgemjdepodofcnmekdobmmbifemhkc"
; L'adresse des packs sur GitHub (la même que dans src\main\services\paquet.js)
#define Packs "https://github.com/Deadspyer/helm-packs/releases/download/"
; L'invitation du serveur Discord de Helm, « contact » de package.json (package.ps1 la donne). Vide : la page dit le serveur sans lien
#ifndef Contact
  #define Contact ""
#endif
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
AppPublisher=Deadspyer
AppSupportURL={#Contact}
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
WizardSizePercent=100,100
WizardResizable=no
; Montrée à chaque fois : elle porte aussi les deux réglages de Windows
DisableDirPage=no
ShowComponentSizes=no
AlwaysShowComponentsList=yes
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
MinVersion=10.0
CloseApplications=yes
RestartApplications=no

[Languages]
Name: "fr"; MessagesFile: "compiler:Languages\French.isl"

[LangOptions]
fr.DialogFontName=Segoe UI
fr.DialogFontSize=9

[Messages]
fr.WizardSelectDir=Ton PC
fr.SelectDirDesc=Où ranger Helm, et comment il s'ouvre.
fr.WizardSelectComponents=Tes modules
fr.SelectComponentsDesc=Une carte pour la lire, son interrupteur pour la changer. Le tableau de bord est toujours installé.
fr.WizardReady=Installation
fr.ReadyLabel1=Un instant.
fr.WizardPreparing=Installation
fr.PreparingDesc=Il reste une chose à régler avant de commencer.
fr.ApplicationsFound=Des programmes se servent de fichiers à mettre à jour. L'installeur peut les fermer.
fr.ApplicationsFound2=Des programmes se servent de fichiers à mettre à jour. L'installeur peut les fermer, puis les rouvrir.
fr.WizardInstalling=Installation
fr.InstallingLabel=Helm s'installe. Voilà ce qui t'attend.
fr.FinishedHeadingLabel=Helm est prêt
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
; Les images de la fenêtre (outils\installeur\images.ps1), sorties au lancement de l'installeur
Source: "installeur\*.bmp"; Flags: dontcopy noencryption
Source: "{#Dossier}\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs
; Les phrases d'Iris, que l'installeur vient de télécharger. À la désinstallation, elles suivent les autres données (cases de la fin)
Source: "{tmp}\Phrases_Iris.zip"; DestDir: "{#DONNEES}\phrases"; DestName: "phrases.zip"; Flags: external ignoreversion uninsneveruninstall; Check: PhrasesVenues
; Les épisodes de la radio, pareil. Helm déballe ce zip à son premier lancement (services\radio.js)
Source: "{tmp}\Frequence_Orbite.zip"; DestDir: "{#DONNEES}\radio"; DestName: "pack.zip"; Flags: external ignoreversion uninsneveruninstall; Check: RadioVenue

[UninstallDelete]
; Le fichier des choix est écrit par l'installeur : sans cette ligne, il restait seul dans le dossier
Type: files; Name: "{app}\helm-install.ini"
Type: dirifempty; Name: "{app}"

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
// ---------------------------------------------------------------- la fenêtre de Helm, posée sur l'assistant d'Inno
// Les pages d'Inno restent, avec le vrai choix et toute leur mécanique : leurs boutons et leurs listes sont hors de la vue, et les cartes,
// les interrupteurs et le bouton bleu agissent dessus
var
  Dpi: Integer; Jeu: String; // la taille d'affichage de Windows, et celle des images qui va avec
  // Un élément à toucher : son fond, ses textes, son interrupteur, et ce qu'il règle (ligne d'Inno, ou 100 + case de la dernière page)
  ZGenre, ZLigne: array of Integer; ZFond, ZInter: array of TBitmapImage; ZNom, ZMot: array of TLabel; ZVuF, ZVuI: array of String;
  // Une page qui avance : l'écran de Helm montré, son mot et la barre
  DVue: array of TBitmapImage; DMot: array of TLabel; DPiste, DPlein: array of TPanel; DNum: array of Integer;
  PNom, PPoint: array of TLabel; // les étapes, dans la colonne
  BSuivant: TBitmapImage; TSuivant, TRetour, TAnnuler, TDepart, TPied, FTitre, FAlerte, FTexte, FTailles, LOui, LNon: TLabel;
  CarteNom: String; CarteMo, RamMo: Integer; CarteNv: Boolean; // la carte graphique et la mémoire vive de ce PC
  Choisi: Integer; // la ligne d'Inno dont la fiche est montrée
  AncienClic: TNotifyEvent;
  Telecharge, TelePhrases, TeleRadio: TDownloadWizardPage;
  Cable, Hangar, DiscordAvant: Boolean; // déjà sur ce PC : un câble audio virtuel, l'extension ; Discord coché avant le dernier clic
  EtatCable, EtatPhrases, EtatRadio, NoteI: Integer; // 1 = téléchargé, 2 = raté
  Note: String;
  PAvant: TWizardPage;
  ATextes: array of TNewStaticText; AApres: array of Integer; // la page « Avant d'installer » : ses textes, et l'espace laissé après chacun

const L_IRIS = 1; L_VOIX = 2; L_IA = 5; L_EXTERNE = 6; L_HANGAR = 8; L_DISCORD = 11; L_SPOTIFY = 12; L_RADIO = 13; L_DEMARRAGE = 15; L_BUREAU = 16;
  CARTE = 0; BANDE = 1; OPTION = 2;
// Les couleurs de Helm (base.css), en bleu-vert-rouge comme les veut Windows
  C_FOND = $0E0906; C_PANNEAU = $1D140D; C_LIGNE = $52402E; C_CLAIR = $F7F0E8; C_DOUX = $BAA895; C_MUET = $86725F; C_ACCENT = $F0C94C; C_ORANGE = $24BFFB;

// ---------------------------------------------------------------- les couleurs de Helm
function SetWindowTheme(Fenetre: HWND; Theme, Listes: String): Integer; external 'SetWindowTheme@uxtheme.dll stdcall delayload';
function DwmSetWindowAttribute(Fenetre: HWND; Quoi: Integer; var Valeur: Integer; Octets: Integer): Integer; external 'DwmSetWindowAttribute@dwmapi.dll stdcall delayload';
function GetWindowLong(Fenetre: HWND; Quoi: Integer): Integer; external 'GetWindowLongW@user32.dll stdcall';
function SetWindowLong(Fenetre: HWND; Quoi, Valeur: Integer): Integer; external 'SetWindowLongW@user32.dll stdcall';
function GetDpiForSystem: Integer; external 'GetDpiForSystem@user32.dll stdcall delayload';
// La barre du haut dans la couleur de Helm (Windows 11) ; ailleurs elle reste celle de Windows
procedure Barre(Fenetre: HWND);
var V: Integer;
begin
  try
    V := 1; DwmSetWindowAttribute(Fenetre, 20, V, 4); V := C_FOND; DwmSetWindowAttribute(Fenetre, 35, V, 4);
    V := C_DOUX; DwmSetWindowAttribute(Fenetre, 36, V, 4); V := C_LIGNE; DwmSetWindowAttribute(Fenetre, 34, V, 4);
  except end;
end;
// Les boutons et les barres de défilement sombres de Windows. Un Windows sans eux garde les siens, clairs
procedure Sombre(C: TWinControl);
begin
  try SetWindowTheme(C.Handle, 'DarkMode_Explorer', ''); except end;
end;
// Tout ce qui est dans Dans prend le fond donné. Un texte déjà coloré garde sa couleur
procedure Habille(Dans: TWinControl; Couleur: TColor);
var I: Integer; C: TControl;
begin
  for I := 0 to Dans.ControlCount - 1 do begin
    C := Dans.Controls[I];
    if C is TNewStaticText then begin
      TNewStaticText(C).Color := Couleur; if TNewStaticText(C).Font.Color = clWindowText then TNewStaticText(C).Font.Color := C_CLAIR;
    end else if C is TNewCheckListBox then begin TNewCheckListBox(C).Color := Couleur; TNewCheckListBox(C).Font.Color := C_CLAIR; Sombre(TWinControl(C)); end
    else if C is TNewMemo then begin TNewMemo(C).Color := C_PANNEAU; TNewMemo(C).Font.Color := C_CLAIR; Sombre(TWinControl(C)); end
    else if C is TEdit then begin TEdit(C).Color := C_PANNEAU; TEdit(C).Font.Color := C_CLAIR; Sombre(TWinControl(C)); end
    else if C is TNewButton then Sombre(TWinControl(C))
    else if C is TNewProgressBar then begin // en bleu de Helm : la couleur ne se choisit que sans le thème de Windows
      try SetWindowTheme(TNewProgressBar(C).Handle, ' ', ' '); except end;
      SendMessage(TNewProgressBar(C).Handle, $409, 0, C_ACCENT); SendMessage(TNewProgressBar(C).Handle, $2001, 0, C_PANNEAU);
    end
    else if C is TBitmapImage then TBitmapImage(C).BackColor := Couleur
    else if C is TNewNotebookPage then begin TNewNotebookPage(C).Color := Couleur; Habille(TWinControl(C), Couleur); end
    else if C is TPanel then Habille(TWinControl(C), TPanel(C).Color)
    else if C is TWinControl then Habille(TWinControl(C), Couleur);
  end;
end;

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
    1: begin Nom := 'iris'; Texte := 'Elle commente ton vol, te prévient et répond. Seule, elle parle avec la voix de Windows et ses phrases écrites. À droite, il y a sa vraie voix, ses oreilles et la conversation.' + #13#10#13#10 + 'Éteinte, elle est coupée. Tu peux la rallumer dans Réglages.'; end;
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

// ---------------------------------------------------------------- ce que ce PC peut porter
// La voix et l'IA d'Iris tournent sur la carte graphique, à côté du jeu. Mesuré le 29/12/2026 sur une RTX 4090 : 2,1 Go pour sa voix et
// 7,5 Go pour ses conversations. CIG demande 4 Go et 16 Go de mémoire vive pour le jeu, et conseille 8 et 32. Tout est lu dans Windows,
// rien n'est envoyé. Une carte ou une mémoire pas reconnue : aucun conseil
function GetPhysicallyInstalledSystemMemory(var Ko: Int64): BOOL; external 'GetPhysicallyInstalledSystemMemory@kernel32.dll stdcall delayload';
// Win32_VideoController plafonne à 4 Go : la vraie taille est dans la fiche du pilote (8 octets, le plus petit d'abord)
function MemoireDe(Nom: String): Integer;
var L: TArrayOfString; I, Mo: Integer; Cle, D: String; B: AnsiString;
begin
  Result := 0; Cle := 'SYSTEM\CurrentControlSet\Control\Class\' + '{4d36e968-e325-11ce-bfc1-08002be10318}';
  if RegGetSubkeyNames(HKLM64, Cle, L) then for I := 0 to GetArrayLength(L) - 1 do
    if RegQueryStringValue(HKLM64, Cle + '\' + L[I], 'DriverDesc', D) and (D = Nom) and RegQueryBinaryValue(HKLM64, Cle + '\' + L[I], 'HardwareInformation.qwMemorySize', B) and (Length(B) >= 5) then begin
      Mo := Ord(B[3]) div 16 + Ord(B[4]) * 16 + Ord(B[5]) * 4096; if Mo > Result then Result := Mo;
    end;
end;
procedure LirePC;
var W, S, R: Variant; I, Mo: Integer; N: String; Ko: Int64;
begin
  CarteNom := ''; CarteMo := 0; CarteNv := False; RamMo := 0;
  try if GetPhysicallyInstalledSystemMemory(Ko) then RamMo := Integer(Ko div 1024); except end;
  try
    W := CreateOleObject('WbemScripting.SWbemLocator'); S := W.ConnectServer('.', 'root\CIMV2'); R := S.ExecQuery('SELECT Name FROM Win32_VideoController');
    for I := 0 to R.Count - 1 do begin
      N := R.ItemIndex(I).Name; Mo := MemoireDe(N);
      if (CarteNom = '') or (Mo > CarteMo) then begin CarteNom := N; CarteMo := Mo; CarteNv := Pos('NVIDIA', Uppercase(N)) > 0; end;
    end;
  except Log('Carte graphique : ' + GetExceptionMessage); end;
#ifdef ESSAI
  if ExpandConstant('{param:carte|}') <> '' then begin CarteNom := ExpandConstant('{param:carte}'); CarteMo := StrToIntDef(ExpandConstant('{param:vram|0}'), 0); RamMo := StrToIntDef(ExpandConstant('{param:ram|0}'), 0); CarteNv := Pos('NVIDIA', Uppercase(CarteNom)) > 0; end;
#endif
  Log(Format('Ce PC : %s, %d Mo, %d Mo de mémoire vive', [CarteNom, CarteMo, RamMo]));
end;
function Go(Mo: Integer): String; begin Result := IntToStr((Mo + 512) div 1024) + ' Go'; end;
// Pour sa voix et ses conversations : 0 rien à dire, 1 un peu juste, 2 déconseillé
function Verdict(I: Integer): Integer;
begin
  Result := 0; if (I <> L_VOIX) and (I <> L_IA) then Exit;
  if (RamMo > 0) and (RamMo < 15800) then Result := 2;
  if (CarteNom = '') or (CarteNv and (CarteMo = 0)) then Exit;
  if not CarteNv then Result := 2
  else if I = L_VOIX then begin if CarteMo < 7800 then Result := 2 else if (CarteMo < 11800) and (Result = 0) then Result := 1; end
  else if CarteMo < 11800 then Result := 2 else if (Result = 0) and ((CarteMo < 15800) or ((RamMo > 0) and (RamMo < 31000))) then Result := 1;
end;
function Pourquoi(I: Integer): String;
var V: Integer;
begin
  Result := ''; V := Verdict(I); if V = 0 then Exit;
  if V = 2 then Result := 'Déconseillé sur ce PC. ' else Result := 'Un peu juste sur ce PC. ';
  if (RamMo > 0) and (RamMo < 15800) then Result := Result + 'Il a ' + Go(RamMo) + ' de mémoire vive, et le jeu en demande déjà 16.'
  else if not CarteNv then begin
    if I = L_VOIX then Result := Result + 'Sa voix est faite pour une carte NVIDIA. Sans elle, Iris garde la voix de Windows.'
    else Result := Result + 'Sans carte NVIDIA, l''IA risque de passer par le processeur, et ses réponses de traîner.';
  end
  else if (I = L_IA) and (CarteMo >= 15800) then Result := Result + 'Il a ' + Go(RamMo) + ' de mémoire vive, et le jeu en conseille 32.'
  else begin
    if I = L_VOIX then Result := Result + 'Sa voix prend 2 à 3 Go sur la carte graphique' else Result := Result + 'Quand elle réfléchit, l''IA prend 7,5 Go sur la carte graphique';
    Result := Result + '. Tu en as ' + IntToStr((CarteMo + 512) div 1024) + ', et le jeu en conseille déjà 8.';
  end;
end;
// Ce qui est déconseillé est éteint d'avance, jamais interdit. Une mise à jour garde les choix déjà faits
procedure Conseiller(Toujours: Boolean);
begin
  if WizardSilent or (ExpandConstant('{param:components|}') <> '') or not Toujours and (WizardForm.PrevAppDir <> '') then Exit;
  if Verdict(L_IA) = 2 then WizardSelectComponents('!iris\ia');
  if Verdict(L_VOIX) = 2 then WizardSelectComponents('!iris\voix');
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
  FTexte.Caption := Texte; FAlerte.Caption := Pourquoi(I); FAlerte.Visible := FAlerte.Caption <> ''; FTexte.Top := FAlerte.Top;
  if FAlerte.Visible then FTexte.Top := FAlerte.Top + FAlerte.Height + 8 * Dpi div 96;
  if (Dl = 0) and (Disque = 0) then Nom := 'Rien à télécharger, compris dans Helm.'
  else begin
    if Deja(I) then Nom := 'Déjà sur ce PC, rien à retélécharger' else if Dl = 0 then Nom := 'À télécharger : rien' else Nom := 'À télécharger : ' + Taille(Dl);
    if Disque > 0 then Nom := Nom + #13#10 + 'Une fois installé : ' + Taille(Disque);
  end;
  FTailles.Caption := Nom;
  if SDl = 0 then Nom := 'Rien à télécharger' else Nom := Taille(SDl) + ' à télécharger';
  Nom := Nom + #13#10 + Taille(SDisque) + ' sur le disque';
  if GetSpaceOnDisk64(ExpandConstant('{userappdata}'), Libre, Tout) then begin
    Nom := Nom + ', ' + Taille(Integer(Libre div 1048576)) + ' libres';
    if Libre div 1048576 < SNeuf then Nom := Nom + '. Pas assez de place';
  end;
  TPied.Caption := Nom;
end;

// ---------------------------------------------------------------- les pièces
function Ech(N: Integer): Integer; begin Result := N * Dpi div 96; end;
procedure Charge(B: TBitmapImage; Nom: String); begin B.Bitmap.LoadFromFile(ExpandConstant('{tmp}\') + Nom + '.bmp'); end;
function Image(Dans: TWinControl; Nom: String; X, Y, L, H: Integer): TBitmapImage;
begin
  Result := TBitmapImage.Create(WizardForm); Result.Parent := Dans; Result.AutoSize := False; Result.Stretch := True; Result.SetBounds(Ech(X), Ech(Y), Ech(L), Ech(H)); Charge(Result, Nom);
end;
// L = 0 : une ligne, à sa largeur
function Mot(Dans: TWinControl; X, Y, L: Integer; T: String; Corps: Integer; Couleur: TColor; Gras: Boolean): TLabel;
begin
  Result := TLabel.Create(WizardForm); Result.Parent := Dans; Result.Transparent := True; Result.ShowAccelChar := False; Result.WordWrap := L > 0;
  if Gras then Result.Font.Name := 'Segoe UI Semibold' else Result.Font.Name := 'Segoe UI';
  Result.Font.Size := Corps; Result.Font.Color := Couleur; Result.AutoSize := True; Result.SetBounds(Ech(X), Ech(Y), Ech(L), Ech(18)); Result.Caption := T;
end;
function Panneau(Dans: TWinControl; Couleur: TColor; X, Y, L, H: Integer): TPanel;
begin
  Result := TPanel.Create(WizardForm); Result.Parent := Dans; Result.BevelOuter := bvNone; Result.ParentBackground := False; Result.Color := Couleur; Result.SetBounds(Ech(X), Ech(Y), Ech(L), Ech(H));
end;

// La page « Ton PC » : ce qui a été lu, et ce que ça donne
procedure MontrerPC;
var T: String; V, A: Integer; P: TWinControl; L: TLabel;
begin
  P := WizardForm.SelectDirPage; V := Verdict(L_VOIX); A := Verdict(L_IA);
  Mot(P, 0, 268, 0, 'Ton PC et l''IA d''Iris', 10, C_CLAIR, True);
  T := 'Carte graphique non reconnue'; if CarteNom <> '' then T := CarteNom; if CarteMo > 0 then T := T + ', ' + Go(CarteMo); if RamMo > 0 then T := T + '. Mémoire vive : ' + Go(RamMo);
  Mot(P, 0, 292, 0, T + '.', 9, C_DOUX, False);
  if (CarteNom = '') or (CarteNv and (CarteMo = 0)) then T := 'Pour l''IA d''Iris, il faut une carte NVIDIA : 8 Go au moins pour sa voix, 16 Go pour discuter avec elle à côté du jeu.'
  else if (V = 0) and (A = 0) then T := 'Tu peux tout prendre : la voix et les conversations d''Iris tournent à côté du jeu.'
  else if not CarteNv then T := 'Attention, la vraie voix d''Iris et ses conversations sont faites pour une carte NVIDIA. Il est conseillé de ne pas les prendre : Iris parlera avec la voix de Windows.'
  else if V = 2 then T := 'Attention, ce PC est léger pour l''IA locale. Il est conseillé de ne prendre ni sa vraie voix, ni ses conversations : Iris parlera avec la voix de Windows, et le jeu ne ralentira pas.'
  else if A = 2 then T := 'Attention, ce PC est un peu léger pour l''IA locale. Sa voix passe, mais il est conseillé de ne pas prendre ses conversations : le jeu ralentirait à chaque réponse.'
  else T := 'Sa voix et ses conversations passent, mais c''est un peu juste : le jeu peut ralentir quand elle répond.';
  if (V = 2) or (A = 2) then if WizardForm.PrevAppDir = '' then T := T + ' C''est éteint d''avance à la page suivante, à toi de voir.' else T := T + ' À la page suivante, à toi de voir.';
  L := Mot(P, 0, 314, 666, T, 9, C_CLAIR, False); if (V > 0) or (A > 0) then L.Font.Color := C_ORANGE;
  Mot(P, 0, 392, 666, 'Une IA à côté du jeu fait travailler et chauffer le PC. Surveille ses températures. L''auteur de Helm n''est pas responsable d''une panne ou d''un dégât matériel, en particulier sous les configurations conseillées.', 9, C_DOUX, False);
end;

// La carte où est rangée une ligne d'Inno
function CarteDe(I: Integer): Integer;
begin
  Result := I; if (I >= L_IRIS) and (I <= L_EXTERNE) then Result := L_IRIS; if I = L_RADIO then Result := L_SPOTIFY;
end;
procedure Redessine;
var K: Integer; Allume, Vu: Boolean; F, I: String;
begin
  for K := 0 to GetArrayLength(ZLigne) - 1 do begin
    if ZLigne[K] >= 100 then Allume := WizardForm.RunList.Checked[ZLigne[K] - 100] else Allume := WizardForm.ComponentsList.Checked[ZLigne[K]];
    if Allume then I := 'inter-1-' + Jeu else I := 'inter-0-' + Jeu;
    if I <> ZVuI[K] then begin Charge(ZInter[K], I); ZVuI[K] := I; end;
    if ZGenre[K] = CARTE then begin
      if CarteDe(Choisi) = ZLigne[K] then F := 'carte-1-' + Jeu else F := 'carte-0-' + Jeu;
      if F <> ZVuF[K] then begin Charge(ZFond[K], F); ZVuF[K] := F; end;
    end;
    if ZGenre[K] = OPTION then begin
      Vu := CarteDe(ZLigne[K]) = CarteDe(Choisi); ZInter[K].Visible := Vu; ZNom[K].Visible := Vu;
      if ZLigne[K] = Choisi then ZNom[K].Font.Color := C_ACCENT else if Verdict(ZLigne[K]) = 2 then ZNom[K].Font.Color := C_ORANGE else ZNom[K].Font.Color := C_CLAIR;
    end;
  end;
end;
// « Iris dans Discord » a besoin de Discord : allumer l'un allume l'autre, éteindre Discord éteint les deux. Une ligne le dit
procedure Bascule(I: Integer);
begin
  // Le choix passe par la liste d'Inno, avec ce qu'il y a dessous, comme un clic dans la sienne
  with WizardForm.ComponentsList do if Checked[I] then CheckItem(I, coUncheck) else CheckItem(I, coCheckWithChildren);
  if AncienClic <> nil then AncienClic(WizardForm.ComponentsList);
  Note := '';
  with WizardForm.ComponentsList do begin
    if Checked[L_EXTERNE] and not Checked[L_DISCORD] then begin
      NoteI := Choisi;
      if DiscordAvant then begin WizardSelectComponents('!iris\externe'); Note := '« Iris dans Discord » est éteint aussi : il a besoin de Discord.'; end
      else begin WizardSelectComponents('liens\discord'); Note := '« Discord » est allumé aussi : Iris dans Discord en a besoin.'; end;
    end;
    DiscordAvant := Checked[L_DISCORD];
  end;
end;
procedure ClicElement(Sender: TObject);
var K, L: Integer; Ici: Boolean;
begin
  for K := 0 to GetArrayLength(ZLigne) - 1 do begin
    Ici := (Sender = ZInter[K]) or (Sender = ZNom[K]);
    if ZFond[K] <> nil then if Sender = ZFond[K] then Ici := True;
    if ZMot[K] <> nil then if Sender = ZMot[K] then Ici := True;
    if Ici then begin
      L := ZLigne[K];
      if L >= 100 then WizardForm.RunList.Checked[L - 100] := not WizardForm.RunList.Checked[L - 100]
      else begin
        if ZGenre[K] <> BANDE then begin if Choisi <> L then Note := ''; Choisi := L; end;
        if (Sender = ZInter[K]) or (ZGenre[K] = BANDE) then Bascule(L);
      end;
      Redessine; if WizardForm.CurPageID = wpSelectComponents then MontrerFiche; Exit;
    end;
  end;
end;
procedure Element(Dans: TWinControl; Genre, Ligne, X, Y: Integer; Nom, Sous: String);
var K, L: Integer;
begin
  K := GetArrayLength(ZLigne);
  SetArrayLength(ZGenre, K + 1); SetArrayLength(ZLigne, K + 1); SetArrayLength(ZFond, K + 1); SetArrayLength(ZInter, K + 1); SetArrayLength(ZNom, K + 1); SetArrayLength(ZMot, K + 1); SetArrayLength(ZVuF, K + 1); SetArrayLength(ZVuI, K + 1);
  ZGenre[K] := Genre; ZLigne[K] := Ligne; ZFond[K] := nil; ZMot[K] := nil; ZVuF[K] := ''; ZVuI[K] := '';
  if Genre = CARTE then begin
    L := 214; ZFond[K] := Image(Dans, 'carte-0-' + Jeu, X, Y, 214, 64); ZNom[K] := Mot(Dans, X + 14, Y + 10, 0, Nom, 10, C_CLAIR, True); ZMot[K] := Mot(Dans, X + 14, Y + 33, 0, Sous, 9, C_DOUX, False);
    ZInter[K] := Image(Dans, 'inter-0-' + Jeu, X + L - 52, Y + 10, 40, 22);
  end else if Genre = BANDE then begin
    L := 666; ZFond[K] := Image(Dans, 'bande-' + Jeu, X, Y, 666, 62); ZInter[K] := Image(Dans, 'inter-0-' + Jeu, X + L - 56, Y + 20, 40, 22);
    if Sous = '' then ZNom[K] := Mot(Dans, X + 16, Y + 21, 580, Nom, 10, C_CLAIR, True) else begin ZNom[K] := Mot(Dans, X + 16, Y + 10, 0, Nom, 10, C_CLAIR, True); ZMot[K] := Mot(Dans, X + 16, Y + 33, 580, Sous, 9, C_DOUX, False); end;
  end else begin
    ZNom[K] := Mot(Dans, X, Y + 1, 0, Nom, 10, C_CLAIR, False); ZInter[K] := Image(Dans, 'inter-0-' + Jeu, X + 184, Y, 40, 22);
  end;
  ZInter[K].OnClick := @ClicElement; ZInter[K].Cursor := crHand; ZNom[K].OnClick := @ClicElement; ZNom[K].Cursor := crHand;
  if ZFond[K] <> nil then begin ZFond[K].OnClick := @ClicElement; ZFond[K].Cursor := crHand; end;
  if ZMot[K] <> nil then begin ZMot[K].OnClick := @ClicElement; ZMot[K].Cursor := crHand; end;
end;
procedure ClicDepart(Sender: TObject);
begin
  WizardForm.TypesCombo.ItemIndex := 0;
  WizardForm.TypesCombo.OnChange(WizardForm.TypesCombo); Conseiller(True);
  Note := ''; DiscordAvant := WizardForm.ComponentsList.Checked[L_DISCORD];
  Redessine; MontrerFiche;
end;

// Pendant un téléchargement ou l'installation : quatre écrans de Helm, l'un après l'autre, et la barre
procedure Decor(Dans: TWinControl);
var K: Integer; J: String;
begin
  K := GetArrayLength(DVue); SetArrayLength(DVue, K + 1); SetArrayLength(DMot, K + 1); SetArrayLength(DPiste, K + 1); SetArrayLength(DPlein, K + 1); SetArrayLength(DNum, K + 1);
  J := Jeu; if J = '200' then J := '150';
  DVue[K] := Image(Dans, 'vue-1-' + J, 0, 0, 666, 250); DMot[K] := Mot(Dans, 0, 260, 0, 'BORD : ton vaisseau, son énergie et ses systèmes.', 10, C_DOUX, False); DNum[K] := 1;
  DPiste[K] := Panneau(Dans, C_LIGNE, 0, 304, 666, 6); DPlein[K] := Panneau(DPiste[K], C_ACCENT, 0, 0, 0, 6);
end;
procedure Avance(K, Mille: Integer);
var N: Integer; J: String;
begin
  if Mille < 0 then Mille := 0; if Mille > 1000 then Mille := 1000;
  DPlein[K].Width := DPiste[K].Width * Mille div 1000; N := Mille * 4 div 1001 + 1;
  if N <> DNum[K] then begin
    J := Jeu; if J = '200' then J := '150';
    DNum[K] := N; Charge(DVue[K], 'vue-' + IntToStr(N) + '-' + J);
    case N of
      1: DMot[K].Caption := 'BORD : ton vaisseau, son énergie et ses systèmes.';
      2: DMot[K].Caption := 'CARTE : où tu es, tes repères et le cap à suivre.';
      3: DMot[K].Caption := 'CARGO : ta tournée, et où poser chaque caisse.';
      4: DMot[K].Caption := 'PC : tes températures, le jeu et tes manettes.';
    end;
  end;
end;
procedure CurInstallProgressChanged(Fait, Tout: Integer);
begin
#ifdef ESSAI
  if ExpandConstant('{param:lent|non}') = 'oui' then Sleep(25);
#endif
  if Tout > 0 then Avance(0, Fait div (Tout div 1000 + 1)); // la première page à écrans est celle de l'installation
end;
function SurTelechargement(const Url, Nom: String; const Fait, Tout: Int64): Boolean;
var K: Integer;
begin
  if Tout > 0 then for K := 1 to GetArrayLength(DVue) - 1 do Avance(K, Integer(Fait * 1000 div Tout));
  Result := True;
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
    // Seulement pour les anciens numéros, de 6.0 à 6.26 : depuis le 29/12/2026, Helm est en 0.6.26.1, et 0.6 est plus récent que 6.26
    if StrToVersion(V, P) and (ComparePackedVersion(P, PackVersionComponents(6, 0, 0, 0)) >= 0) then begin
      if ComparePackedVersion(P, PackVersionComponents(6, 5, 0, 0)) < 0 then WizardSelectComponents('tablette');
      if (ComparePackedVersion(P, PackVersionComponents(6, 12, 0, 0)) < 0) and WizardIsComponentSelected('iris\voix') then WizardSelectComponents('iris\voix\phrases');
    end;
end;

// ---------------------------------------------------------------- avant d'installer
// La licence du SDK de Star Citizen demande de dire, avant l'installation, ce que fait l'outil, ses limites, ce qu'il fait des données et
// qui contacter. Montrée une fois : RegisterPreviousData retient qu'elle a été lue, une mise à jour ne la remontre pas
procedure ClicContact(Sender: TObject);
var Code: Integer;
begin
  if '{#Contact}' <> '' then ShellExec('open', '{#Contact}', '', '', SW_SHOWNORMAL, ewNoWait, Code);
end;
function Paragraphe(T: String; Couleur: TColor; Gras: Boolean; Apres: Integer): TNewStaticText;
var I: Integer;
begin
  Result := TNewStaticText.Create(WizardForm); Result.Parent := PAvant.Surface; Result.AutoSize := False; Result.WordWrap := True;
  if Gras then begin Result.Font.Style := [fsBold]; Result.Font.Size := Result.Font.Size + 1; end;
  Result.Font.Color := Couleur; Result.Caption := T;
  I := GetArrayLength(ATextes); SetArrayLength(ATextes, I + 1); SetArrayLength(AApres, I + 1); ATextes[I] := Result; AApres[I] := Apres;
end;
procedure Bloc(Titre, T: String);
begin
  Paragraphe(Titre, C_ACCENT, True, 3); Paragraphe(T, C_CLAIR, False, 14);
end;
procedure CreerAvant;
var S: TNewStaticText;
begin
  PAvant := CreateCustomPage(wpWelcome, 'Avant d''installer', 'Ce que fait Helm, ses limites et tes données.');
  Bloc('Ce que fait Helm', 'Un tableau de bord tactile pour Star Citizen, avec Iris, une assistante qui parle et qui écoute. Helm lit les données de vol que le jeu partage, son journal et tes touches. Il ne modifie aucun fichier du jeu et ne lit pas sa mémoire.');
  Bloc('Ses limites', 'Helm est en test : tous les essais en jeu sont encore en cours. Des éléments peuvent manquer ou mal fonctionner.' + #13#10 + 'Il envoie au jeu les commandes que tu demandes, du doigt ou à la voix. Quelques-unes peuvent s''enchaîner. C''est éteint au départ : les conditions du jeu interdisent les logiciels de macros, à toi de choisir.');
  Bloc('Tes données', 'Tes données de vol, ta voix, tes réglages et ton stock restent sur ce PC. Helm va chercher en ligne des données publiques du jeu, ses packs et ses moteurs, sans rien dire de toi. Discord et Spotify ne servent que si tu les relies. En désinstallant Helm, tu choisis ce qui reste et ce qui s''efface.');
  if '{#Contact}' = '' then Bloc('Une question, un souci', 'Sur le serveur Discord de Helm.')
  else begin
    Paragraphe('Une question, un souci', C_ACCENT, True, 3);
    S := Paragraphe('Le serveur Discord de Helm : {#Contact}', C_CLAIR, False, 14); S.Font.Style := [fsUnderline]; S.Cursor := crHand; S.OnClick := @ClicContact;
  end;
  Paragraphe('Projet de fan, gratuit et indépendant, ni approuvé ni soutenu par Roberts Space Industries ou Cloud Imperium Games.' + #13#10 + 'This is an unofficial Fansite. © 2012-2026 Cloud Imperium Rights LLC and Cloud Imperium Rights Ltd.', C_DOUX, False, 0);
end;
// Faite à l'ouverture de la page : avant, la fenêtre n'a pas sa taille
procedure PlacerAvant;
var I, Y: Integer;
begin
  Y := 0;
  for I := 0 to GetArrayLength(ATextes) - 1 do begin
    ATextes[I].SetBounds(0, Y, PAvant.SurfaceWidth, ScaleY(18)); ATextes[I].AdjustHeight; Y := Y + ATextes[I].Height + ScaleY(AApres[I]);
  end;
end;
procedure RegisterPreviousData(Cle: Integer);
begin
  SetPreviousData(Cle, 'avant', '1');
end;
function ShouldSkipPage(Page: Integer): Boolean;
begin
  Result := (Page = PAvant.ID) and (GetPreviousData('avant', '') = '1');
end;

// Une page de téléchargement : l'écran de Helm et sa barre, la barre d'Inno hors de la vue
procedure PageDe(P: TDownloadWizardPage);
begin
  Decor(P.Surface); P.ProgressBar.Anchors := [akLeft, akTop]; P.ProgressBar.Left := -Ech(4000);
  P.Msg1Label.SetBounds(0, Ech(320), Ech(666), Ech(18)); P.Msg2Label.SetBounds(0, Ech(342), Ech(666), Ech(18)); P.AbortButton.Caption := 'Arrêter'; P.AbortButton.Anchors := [akLeft, akTop]; P.AbortButton.SetBounds(Ech(556), Ech(378), Ech(110), P.AbortButton.Height);
end;
procedure ClicSuivant(Sender: TObject); begin if WizardForm.NextButton.Enabled then WizardForm.NextButton.OnClick(WizardForm.NextButton); end;
procedure ClicRetour(Sender: TObject); begin WizardForm.BackButton.OnClick(WizardForm.BackButton); end;
procedure ClicAnnuler(Sender: TObject); begin WizardForm.CancelButton.OnClick(WizardForm.CancelButton); end;
procedure ClicPied(Sender: TObject); begin if WizardForm.CurPageID <> wpSelectComponents then ClicContact(Sender); end;
procedure Loin(C: TControl); begin C.Left := -Ech(4000); end; // hors de la vue, mais toujours là pour Inno

procedure MettreEnPlace;
var I: Integer; T: String;
begin
  Dpi := 96; try Dpi := GetDpiForSystem; except end; if Dpi < 96 then Dpi := 96;
  if Dpi <= 96 then Jeu := '100' else if Dpi <= 144 then Jeu := '150' else Jeu := '200';
  for I := 0 to 1 do begin ExtractTemporaryFile('carte-' + IntToStr(I) + '-' + Jeu + '.bmp'); ExtractTemporaryFile('inter-' + IntToStr(I) + '-' + Jeu + '.bmp'); end;
  ExtractTemporaryFile('colonne-' + Jeu + '.bmp'); ExtractTemporaryFile('bande-' + Jeu + '.bmp'); ExtractTemporaryFile('fiche-' + Jeu + '.bmp'); ExtractTemporaryFile('bouton-' + Jeu + '.bmp');
  T := Jeu; if T = '200' then T := '150'; for I := 1 to 4 do ExtractTemporaryFile('vue-' + IntToStr(I) + '-' + T + '.bmp');
  with WizardForm do begin
    ClientWidth := Ech(960); ClientHeight := Ech(620); Barre(Handle);
    SetWindowLong(Handle, -20, GetWindowLong(Handle, -20) or $02000000); // WS_EX_COMPOSITED : dessinée d'un coup, sans clignoter
    OuterNotebook.Anchors := [akLeft, akTop]; OuterNotebook.SetBounds(Ech(230), 0, Ech(730), Ech(540));
    MainPanel.Anchors := [akLeft, akTop]; MainPanel.SetBounds(0, 0, Ech(730), Ech(88));
    InnerNotebook.Anchors := [akLeft, akTop]; InnerNotebook.SetBounds(Ech(32), Ech(92), Ech(666), Ech(446));
    WizardSmallBitmapImage.Visible := False; WizardBitmapImage.Visible := False; WizardBitmapImage2.Visible := False; Bevel.Visible := False; Bevel1.Visible := False;
    PageNameLabel.Font.Name := 'Segoe UI Semibold'; PageNameLabel.Font.Style := []; PageNameLabel.Font.Size := 17; PageNameLabel.AutoSize := False; PageNameLabel.SetBounds(Ech(32), Ech(18), Ech(666), Ech(34));
    PageDescriptionLabel.AutoSize := False; PageDescriptionLabel.WordWrap := False; PageDescriptionLabel.SetBounds(Ech(32), Ech(54), Ech(690), Ech(20));
    Loin(NextButton); Loin(BackButton); Loin(CancelButton); Loin(RunList); Loin(ProgressGauge); Loin(FilenameLabel); Loin(ReadyMemo); Loin(ReadyLabel); Loin(DiskSpaceLabel);
    SelectDirBitmapImage.Visible := False; Loin(SelectDirLabel); Loin(SelectDirBrowseLabel); SelectDirLabel.Visible := False; SelectDirBrowseLabel.Visible := False;
    SelectComponentsLabel.Visible := False; ComponentsList.Visible := False; TypesCombo.Visible := False; ComponentsDiskSpaceLabel.Visible := False; ReadyMemo.Visible := False; ReadyLabel.Visible := False;
    DirEdit.Anchors := [akLeft, akTop]; DirEdit.SetBounds(0, Ech(30), Ech(544), DirEdit.Height); DirBrowseButton.Anchors := [akLeft, akTop]; DirBrowseButton.SetBounds(Ech(556), Ech(29), Ech(110), DirEdit.Height + Ech(2));
    FinishedHeadingLabel.Font.Name := 'Segoe UI Semibold'; FinishedHeadingLabel.Font.Style := []; FinishedHeadingLabel.Font.Size := 17; FinishedHeadingLabel.AutoSize := False; FinishedHeadingLabel.Anchors := [akLeft, akTop]; FinishedHeadingLabel.SetBounds(Ech(32), Ech(18), Ech(666), Ech(34));
    FinishedLabel.Anchors := [akLeft, akTop]; FinishedLabel.SetBounds(Ech(32), Ech(54), Ech(666), Ech(40));
    StatusLabel.Anchors := [akLeft, akTop]; StatusLabel.SetBounds(0, Ech(320), Ech(666), Ech(20));
    AncienClic := ComponentsList.OnClickCheck;
  end;
  // La colonne et ses étapes
  Image(WizardForm, 'colonne-' + Jeu, 0, 0, 230, 620); SetArrayLength(PNom, 5); SetArrayLength(PPoint, 5);
  for I := 0 to 4 do begin
    case I of 0: T := 'Avant d''installer'; 1: T := 'Ton PC'; 2: T := 'Tes modules'; 3: T := 'Installation'; 4: T := 'Terminé'; end;
    PPoint[I] := Mot(WizardForm, 40, 318 + 36 * I, 0, '○', 10, C_LIGNE, False); PPoint[I].Font.Name := 'Segoe UI Symbol'; PNom[I] := Mot(WizardForm, 66, 317 + 36 * I, 0, T, 10, C_DOUX, False);
  end;
  // Le bas : le bouton bleu, et les mots à toucher
  BSuivant := Image(WizardForm, 'bouton-' + Jeu, 768, 552, 160, 44); BSuivant.OnClick := @ClicSuivant; BSuivant.Cursor := crHand;
  TSuivant := Mot(WizardForm, 768, 563, 0, 'CONTINUER', 11, C_FOND, True); TSuivant.OnClick := @ClicSuivant; TSuivant.Cursor := crHand;
  TRetour := Mot(WizardForm, 690, 564, 0, 'Retour', 11, C_CLAIR, False); TRetour.OnClick := @ClicRetour; TRetour.Cursor := crHand;
  TAnnuler := Mot(WizardForm, 868, 564, 0, 'Annuler', 11, C_CLAIR, False); TAnnuler.OnClick := @ClicAnnuler; TAnnuler.Cursor := crHand;
  TPied := Mot(WizardForm, 262, 557, 0, '', 9, C_DOUX, False); TPied.OnClick := @ClicPied;
  // Ton PC
  Mot(WizardForm.SelectDirPage, 0, 2, 0, 'Le dossier de Helm', 10, C_CLAIR, True); Mot(WizardForm.SelectDirPage, 0, 92, 0, 'À l''ouverture', 10, C_CLAIR, True);
  Element(WizardForm.SelectDirPage, BANDE, L_DEMARRAGE, 0, 118, 'Lancer Helm au démarrage', 'Il s''ouvre avec Windows, sur l''écran tactile. Se change aussi dans Réglages.');
  Element(WizardForm.SelectDirPage, BANDE, L_BUREAU, 0, 190, 'Raccourci sur le Bureau', 'Une icône Helm sur le Bureau.');
  // Tes modules : six cartes, et la fiche de celle qui est choisie, avec ses options
  with WizardForm do begin
    Element(SelectComponentsPage, CARTE, L_IRIS, 0, 0, 'Iris', 'L''assistante de bord'); Element(SelectComponentsPage, CARTE, 7, 226, 0, 'Suivi de la tête', 'Webcam ou infrarouge'); Element(SelectComponentsPage, CARTE, L_HANGAR, 452, 0, 'Mon hangar', 'Tes vaisseaux en 3D');
    Element(SelectComponentsPage, CARTE, 9, 0, 74, 'Tablette', 'Helm sur un autre écran'); Element(SelectComponentsPage, CARTE, L_DISCORD, 226, 74, 'Discord', 'Salon, micro et chat'); Element(SelectComponentsPage, CARTE, L_SPOTIFY, 452, 74, 'Spotify', 'Ta musique et la radio');
    Image(SelectComponentsPage, 'fiche-' + Jeu, 0, 152, 666, 290);
    FTitre := Mot(SelectComponentsPage, 18, 164, 0, '', 12, C_ACCENT, True); FAlerte := Mot(SelectComponentsPage, 18, 192, 380, '', 9, C_ORANGE, False); FTexte := Mot(SelectComponentsPage, 18, 192, 380, '', 9, C_CLAIR, False); FTailles := Mot(SelectComponentsPage, 18, 398, 0, '', 9, C_DOUX, False);
    for I := 2 to 6 do Element(SelectComponentsPage, OPTION, I, 424, 170 + 38 * (I - 2), ComponentsList.ItemCaption[I], '');
    Element(SelectComponentsPage, OPTION, L_RADIO, 424, 170, 'Fréquence Orbite', '');
    TDepart := Mot(SelectComponentsPage, 424, 408, 0, 'Revenir au choix de départ', 9, C_ACCENT, False); TDepart.OnClick := @ClicDepart; TDepart.Cursor := crHand;
  end;
  Choisi := L_IRIS;
end;

procedure InitializeWizard;
begin
  MettreEnPlace; CreerAvant;
  Cable := AvecCable; Hangar := AvecXplorer;
#ifdef ESSAI
  if ExpandConstant('{param:xplorer|vrai}') = 'non' then Hangar := False;
#endif
  Decor(WizardForm.InstallingPage);
  Telecharge := CreateDownloadPage('Installation', 'VB-CABLE, le câble audio d''Iris dans Discord, depuis www.vb-cable.com.', @SurTelechargement);
  TelePhrases := CreateDownloadPage('Installation', 'Les phrases d''Iris. Avec « Arrêter », Helm les prendra à son premier lancement.', @SurTelechargement);
  TeleRadio := CreateDownloadPage('Installation', 'Les épisodes de la radio. Avec « Arrêter », Helm les prendra à son premier lancement.', @SurTelechargement);
  Telecharge.ShowBaseNameInsteadOfUrl := True; TelePhrases.ShowBaseNameInsteadOfUrl := True; TeleRadio.ShowBaseNameInsteadOfUrl := True;
  PageDe(Telecharge); PageDe(TelePhrases); PageDe(TeleRadio);
  ReprendreAncienChoix; ProposerNouveautes;
  LirePC; Conseiller(False); MontrerPC;
  // Les couleurs, une fois toutes les pages faites
  with WizardForm do begin
    Color := C_FOND; MainPanel.Color := C_FOND; WelcomePage.Color := C_FOND; InnerPage.Color := C_FOND; FinishedPage.Color := C_FOND;
    PageNameLabel.Font.Color := C_CLAIR; PageDescriptionLabel.Font.Color := C_DOUX; FinishedHeadingLabel.Font.Color := C_CLAIR; FinishedLabel.Font.Color := C_DOUX; StatusLabel.Font.Color := C_DOUX;
    Habille(MainPanel, C_FOND); Habille(WelcomePage, C_FOND); Habille(InnerPage, C_FOND); Habille(FinishedPage, C_FOND);
  end;
#ifdef ESSAI
  WizardForm.Position := poDesigned; WizardForm.Left := -4000; WizardForm.Top := 100;
#endif
end;

// Windows écrit toujours en noir à côté d'une case ronde : quand un fichier de Helm est en cours d'usage, les deux choix ont leur texte à part
procedure ClicOui(Sender: TObject); begin WizardForm.PreparingYesRadio.Checked := True; end;
procedure ClicNon(Sender: TObject); begin WizardForm.PreparingNoRadio.Checked := True; end;
procedure MontrerPreparation;
begin
  with WizardForm do begin
    if LOui = nil then begin
      LOui := Mot(PreparingPage, 0, 0, 0, 'Fermer pour moi', 10, C_CLAIR, False); LOui.OnClick := @ClicOui; LNon := Mot(PreparingPage, 0, 0, 0, 'Laisser ouvert : la mise à jour peut rester incomplète', 10, C_CLAIR, False); LNon.OnClick := @ClicNon;
    end;
    PreparingYesRadio.Width := Ech(18); PreparingNoRadio.Width := Ech(18); PreparingErrorBitmapImage.Visible := False; PreparingLabel.Left := 0; PreparingLabel.Width := Ech(666); PreparingMemo.Left := 0; PreparingMemo.Width := Ech(666); PreparingMemo.ScrollBars := ssNone; PreparingYesRadio.Left := 0; PreparingNoRadio.Left := 0;
    LOui.Left := PreparingYesRadio.Left + Ech(22); LOui.Top := PreparingYesRadio.Top; LOui.Visible := PreparingYesRadio.Visible; LNon.Left := LOui.Left; LNon.Top := PreparingNoRadio.Top; LNon.Visible := PreparingNoRadio.Visible;
  end;
end;

procedure CurPageChanged(Page: Integer);
var I, Etape: Integer; Quoi: String; Vu: Boolean;
begin
  if Page = PAvant.ID then PlacerAvant;
  if Page = wpSelectComponents then DiscordAvant := WizardForm.ComponentsList.Checked[L_DISCORD];
  if Page = wpPreparing then MontrerPreparation;
  // La colonne : fait, ici, à venir
  Etape := 3; if Page = PAvant.ID then Etape := 0; if Page = wpSelectDir then Etape := 1; if Page = wpSelectComponents then Etape := 2; if Page = wpFinished then Etape := 4;
  for I := 0 to 4 do begin
    if I <= Etape then PPoint[I].Font.Color := C_ACCENT else PPoint[I].Font.Color := C_MUET; if I < Etape then PPoint[I].Caption := '●' else PPoint[I].Caption := '○';
    if I = Etape then PNom[I].Font.Color := C_CLAIR else if I < Etape then PNom[I].Font.Color := C_DOUX else PNom[I].Font.Color := C_MUET;
  end;
  // Le bas
  Vu := WizardForm.NextButton.Visible and (Page <> wpReady); BSuivant.Visible := Vu; TSuivant.Visible := Vu;
  Quoi := 'CONTINUER'; if Page = wpSelectComponents then Quoi := 'INSTALLER'; if Page = wpFinished then Quoi := 'TERMINER';
  TSuivant.Caption := Quoi; TSuivant.Left := BSuivant.Left + (BSuivant.Width - TSuivant.Width) div 2; TSuivant.Top := BSuivant.Top + (BSuivant.Height - TSuivant.Height) div 2;
  TRetour.Visible := (Page = wpSelectComponents) or (Page = wpSelectDir) and WizardForm.BackButton.Visible; TAnnuler.Visible := not Vu and (Page = wpInstalling);
  TRetour.Left := BSuivant.Left - TRetour.Width - Ech(26); TAnnuler.Left := BSuivant.Left + BSuivant.Width - TAnnuler.Width;
  if ('{#Contact}' <> '') and (Page <> PAvant.ID) then begin TPied.Caption := 'Une question ? Le serveur Discord de Helm'; TPied.Cursor := crHand; end else TPied.Caption := '';
  if Page = wpSelectComponents then begin TPied.Cursor := crDefault; MontrerFiche; end;
  TPied.Top := Ech(574) - TPied.Height div 2;
  // La dernière page : une bande par chose qui reste à faire
  if Page = wpFinished then begin
    Quoi := ''; if EtatPhrases = 2 then Quoi := 'Les phrases d''Iris';
    if EtatRadio = 2 then if Quoi = '' then Quoi := 'Les épisodes de la radio' else Quoi := Quoi + ' et les épisodes de la radio';
    if Quoi <> '' then if EtatRadio = 2 then Quoi := Quoi + ' n''ont pas pu être téléchargés' else Quoi := Quoi + ' n''ont pas pu être téléchargées';
    if Quoi = '' then WizardForm.FinishedLabel.Caption := 'Il ne manque que toi.' else WizardForm.FinishedLabel.Caption := Quoi + ' : Helm s''en occupera tout seul à son lancement.';
    WizardForm.FinishedLabel.SetBounds(Ech(32), Ech(54), Ech(666), Ech(38));
    for I := 0 to WizardForm.RunList.Items.Count - 1 do Element(WizardForm.FinishedPage, BANDE, 100 + I, 32, 100 + 72 * I, WizardForm.RunList.ItemCaption[I], '');
  end;
  Redessine;
  // La page « Prêt à installer » d'Inno ne sert plus à rien : elle se passe toute seule
  if (Page = wpReady) and not WizardSilent then PostMessage(WizardForm.NextButton.Handle, $F5, 0, 0);
end;

// Les phrases d'Iris et les épisodes de la radio : deux fichiers par pack, sur GitHub, à une adresse qui ne change pas. Le petit donne
// l'empreinte du gros. Le même pack déjà sur ce PC n'est pas repris. Un échec n'arrête rien : Helm s'en charge à son lancement
// (services\paquet.js)
function Entre(S, Avant, Apres: String): String;
var P: Integer;
begin
  Result := ''; P := Pos(Avant, S); if P = 0 then Exit;
  S := Copy(S, P + Length(Avant), Length(S)); P := Pos(Apres, S); if P > 0 then Result := Copy(S, 1, P - 1);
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
// Quoi : le nom du pack en ligne. Rend 0 (déjà à jour), 1 (téléchargé) ou 2 (raté)
function PrendrePack(P: TDownloadWizardPage; Radio: Boolean; Quoi, Zip, Version: String): Integer;
var Info: AnsiString; Url, Sha: String;
begin
  Result := 2;
  P.Show;
  try
    try
      Url := '{#Packs}' + Quoi + '/' + Version;
#ifdef ESSAI
      if ExpandConstant('{param:' + Quoi + '|ok}') = 'coupe' then Url := 'https://127.0.0.1:9/rien';
#endif
      Prend(P, Url, Version, '');
      if not LoadStringFromFile(ExpandConstant('{tmp}\') + Version, Info) then RaiseException('version illisible');
      Sha := Lowercase(Entre(Entre(String(Info), '"sha256"', '}'), '"', '"'));
      if Length(Sha) <> 64 then RaiseException('empreinte absente');
#ifdef ESSAI
      if ExpandConstant('{param:' + Quoi + '|ok}') = 'abime' then Sha := '00' + Copy(Sha, 3, 62);
#endif
      if PackDeja(Radio, Entre(Entre(String(Info), '"version"', ','), '"', '"'), Sha) then begin Result := 0; Log(Quoi + ' : déjà à jour'); end
      else begin
        Prend(P, '{#Packs}' + Quoi + '/' + Zip, Zip, Sha); Result := 1; Log(Quoi + ' : téléchargé');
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

procedure InitializeUninstallProgressForm;
begin
  with UninstallProgressForm do begin
    Barre(Handle); Color := C_PANNEAU; MainPanel.Color := C_PANNEAU; InnerPage.Color := C_FOND; Bevel.Visible := False; Bevel1.Visible := False;
    PageNameLabel.Font.Color := C_ACCENT; PageDescriptionLabel.Font.Color := C_DOUX;
    Habille(MainPanel, C_PANNEAU); Habille(InnerPage, C_FOND); Sombre(CancelButton);
  end;
end;

// Windows écrit toujours en noir à côté d'une case : le titre est donc un texte à part, qui coche aussi
procedure ClicTitre(Sender: TObject);
var C: TNewCheckBox;
begin
  C := TNewCheckBox(TNewStaticText(Sender).FocusControl); C.Checked := not C.Checked;
end;
procedure MenageMontre(Sender: TObject); begin Barre(TWinControl(Sender).Handle); Habille(TWinControl(Sender), C_FOND); end; // une fois la fenêtre là : avant, Windows refait ses boutons
function Case_(P: TSetupForm; Y: Integer; Titre, Aide: String; Coche: Boolean): TNewCheckBox;
var T: TNewStaticText;
begin
  Result := TNewCheckBox.Create(P); Result.Parent := P; Result.SetBounds(ScaleX(20), Y, ScaleX(17), ScaleY(17)); Result.Caption := ''; Result.Checked := Coche;
  T := TNewStaticText.Create(P); T.Parent := P; T.AutoSize := False; T.SetBounds(ScaleX(38), Y, P.ClientWidth - ScaleX(58), ScaleY(18)); T.Caption := Titre; T.FocusControl := Result; T.OnClick := @ClicTitre; T.Font.Style := [fsBold];
  T := TNewStaticText.Create(P); T.Parent := P; T.AutoSize := False; T.WordWrap := True; T.SetBounds(ScaleX(38), Y + ScaleY(21), P.ClientWidth - ScaleX(58), ScaleY(34)); T.Caption := Aide; T.Font.Color := C_DOUX;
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
    P.Color := C_FOND; Habille(P, C_FOND); P.OnShow := @MenageMontre;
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
