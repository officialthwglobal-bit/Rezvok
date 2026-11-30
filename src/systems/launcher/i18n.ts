import type { LauncherLanguage } from './types.ts';

export interface LauncherCopy {
  readonly brandSubtitle: string;
  readonly navSingleplayer: string;
  readonly navMultiplayer: string;
  readonly navProfile: string;
  readonly navSettings: string;
  readonly navAccount: string;
  readonly guestModeLabel: string;
  readonly backToMenu: string;
  readonly playSingleplayer: string;
  readonly enterWorld: string;
  readonly homeHeadline: string;
  readonly homeDescription: string;
  readonly homeGuestHint: string;
  readonly singleplayerTitle: string;
  readonly singleplayerSubtitle: string;
  readonly worldAccessLabel: string;
  readonly worldEngineLabel: string;
  readonly worldEnvironmentLabel: string;
  readonly multiplayerTitle: string;
  readonly multiplayerComingSoon: string;
  readonly multiplayerSummary: string;
  readonly multiplayerInstancesNote: string;
  readonly profileTitle: string;
  readonly profileSubtitle: string;
  readonly profileLocalNotice: string;
  readonly saveProfile: string;
  readonly profileSaved: string;
  readonly resetDefaults: string;
  readonly settingsTitle: string;
  readonly settingsSubtitle: string;
  readonly tabGraphics: string;
  readonly tabAudio: string;
  readonly tabControls: string;
  readonly tabInterface: string;
  readonly accountTitle: string;
  readonly accountSubtitle: string;
  readonly accountUnavailableHeading: string;
  readonly accountUnavailableDetail: string;
  readonly continueAsGuest: string;
  readonly loadingModuleTitle: string;
  readonly loadingModuleDetail: string;
  readonly loadingEnteringDetail: string;
  readonly returnToLauncher: string;
}

export const LAUNCHER_COPY: Readonly<Record<LauncherLanguage, LauncherCopy>> = {
  en: {
    brandSubtitle: 'Shopping Mall',
    navSingleplayer: 'Singleplayer',
    navMultiplayer: 'Multiplayer',
    navProfile: 'Player Profile',
    navSettings: 'Settings',
    navAccount: 'Account / Sign In',
    guestModeLabel: 'Guest Mode · Local device only',
    backToMenu: 'Back to Menu',
    playSingleplayer: 'Play Singleplayer',
    enterWorld: 'Enter World',
    homeHeadline: 'Rezvok Mega Mall',
    homeDescription:
      'Enter an interactive 3D shopping world directly in your browser. Explore the mall architecture in Singleplayer as a guest with no sign-in required.',
    homeGuestHint: 'Guest Exploration active · Login will only be required before future checkout',
    singleplayerTitle: 'Select World',
    singleplayerSubtitle: 'One main Mega Mall world is available in this release.',
    worldAccessLabel: 'Access',
    worldEngineLabel: '3D Engine',
    worldEnvironmentLabel: 'Available Environment',
    multiplayerTitle: 'Multiplayer',
    multiplayerComingSoon: 'Multiplayer — Coming Soon',
    multiplayerSummary:
      'Real-time multiplayer is not active in this release. No multiplayer servers or live instances are currently running.',
    multiplayerInstancesNote:
      'Planned future releases will host multiple synchronized instances of the same Rezvok Mega Mall world backed by one shared marketplace.',
    profileTitle: 'Player Profile',
    profileSubtitle: 'Customize your local guest character appearance for this device.',
    profileLocalNotice: 'Saved locally in this browser · Not synchronized to a cloud account',
    saveProfile: 'Save Profile',
    profileSaved: 'Profile saved locally',
    resetDefaults: 'Reset Defaults',
    settingsTitle: 'Settings',
    settingsSubtitle: 'Adjust active graphics, camera controls, and launcher interface preferences.',
    tabGraphics: 'Graphics',
    tabAudio: 'Audio',
    tabControls: 'Controls',
    tabInterface: 'Interface',
    accountTitle: 'Account / Sign In',
    accountSubtitle: 'Manage sign-in access for future checkout and account-linked services.',
    accountUnavailableHeading: 'Google Account Sign-In Not Yet Configured',
    accountUnavailableDetail:
      'Authentication services are not provisioned in this build. You can explore Rezvok Mega Mall freely as a guest without creating an account.',
    continueAsGuest: 'Continue as Guest',
    loadingModuleTitle: 'Opening Rezvok Mega Mall',
    loadingModuleDetail: 'Loading Babylon.js engine and 3D world module…',
    loadingEnteringDetail: 'Mounting Rezvok World viewport…',
    returnToLauncher: 'Back to Launcher',
  },
  ms: {
    brandSubtitle: 'Pusat Beli-Belah',
    navSingleplayer: 'Pemain Tunggal',
    navMultiplayer: 'Berbilang Pemain',
    navProfile: 'Profil Pemain',
    navSettings: 'Tetapan',
    navAccount: 'Akaun / Log Masuk',
    guestModeLabel: 'Mod Tetamu · Peranti ini sahaja',
    backToMenu: 'Kembali ke Menu',
    playSingleplayer: 'Main Pemain Tunggal',
    enterWorld: 'Masuk Dunia',
    homeHeadline: 'Rezvok Mega Mall',
    homeDescription:
      'Terokai dunia pusat beli-belah 3D interaktif terus di pelayar anda. Masuk mod Pemain Tunggal sebagai tetamu tanpa perlu log masuk.',
    homeGuestHint: 'Penerokaan Tetamu aktif · Log masuk hanya diperlukan sebelum pembayaran masa depan',
    singleplayerTitle: 'Pilih Dunia',
    singleplayerSubtitle: 'Satu dunia utama Mega Mall tersedia dalam keluaran ini.',
    worldAccessLabel: 'Akses',
    worldEngineLabel: 'Enjin 3D',
    worldEnvironmentLabel: 'Persekitaran Tersedia',
    multiplayerTitle: 'Berbilang Pemain',
    multiplayerComingSoon: 'Berbilang Pemain — Akan Datang',
    multiplayerSummary:
      'Mod berbilang pemain masa nyata belum aktif dalam keluaran ini. Tiada pelayan atau sesi langsung sedang beroperasi.',
    multiplayerInstancesNote:
      'Keluaran masa hadapan akan menyokong beberapa instans serentak Rezvok Mega Mall yang berkongsi data pasaran yang sama.',
    profileTitle: 'Profil Pemain',
    profileSubtitle: 'Sesuaikan penampilan watak tetamu tempatan untuk peranti ini.',
    profileLocalNotice: 'Disimpan secara tempatan di pelayar ini · Tidak disegerakkan ke akaun awan',
    saveProfile: 'Simpan Profil',
    profileSaved: 'Profil disimpan secara tempatan',
    resetDefaults: 'Tetap Semula',
    settingsTitle: 'Tetapan',
    settingsSubtitle: 'Laraskan grafik aktif, kawalan kamera, dan pilihan antara muka pelancar.',
    tabGraphics: 'Grafik',
    tabAudio: 'Audio',
    tabControls: 'Kawalan',
    tabInterface: 'Antara Muka',
    accountTitle: 'Akaun / Log Masuk',
    accountSubtitle: 'Urus akses log masuk untuk pembayaran dan perkhidmatan akaun masa depan.',
    accountUnavailableHeading: 'Log Masuk Akaun Google Belum Dikonfigurasi',
    accountUnavailableDetail:
      'Perkhidmatan pengesahan belum disediakan dalam binaan ini. Anda boleh meneroka Rezvok Mega Mall secara bebas sebagai tetamu.',
    continueAsGuest: 'Teruskan sebagai Tetamu',
    loadingModuleTitle: 'Membuka Rezvok Mega Mall',
    loadingModuleDetail: 'Memuatkan enjin Babylon.js dan modul dunia 3D…',
    loadingEnteringDetail: 'Menyediakan paparan Rezvok World…',
    returnToLauncher: 'Kembali ke Pelancar',
  },
  zh: {
    brandSubtitle: '虚拟购物中心',
    navSingleplayer: '单人模式',
    navMultiplayer: '多人联机',
    navProfile: '玩家档案',
    navSettings: '设置',
    navAccount: '账号 / 登录',
    guestModeLabel: '访客模式 · 仅保存在本地设备',
    backToMenu: '返回主菜单',
    playSingleplayer: '开始单人探索',
    enterWorld: '进入世界',
    homeHeadline: 'Rezvok Mega Mall',
    homeDescription:
      '在浏览器中直接进入交互式 3D 虚拟购物世界。无需登录即可以访客身份在单人模式中探索商场空间。',
    homeGuestHint: '访客探索已开启 · 仅在未来结账流程前需要登录',
    singleplayerTitle: '选择世界',
    singleplayerSubtitle: '当前版本提供一个真实的 Mega Mall 主世界。',
    worldAccessLabel: '访问模式',
    worldEngineLabel: '3D 引擎',
    worldEnvironmentLabel: '当前可用场景',
    multiplayerTitle: '多人联机',
    multiplayerComingSoon: '多人联机 — 敬请期待',
    multiplayerSummary:
      '当前版本尚未启用实时多人联机功能，目前没有运行中的联机服务器或房间实例。',
    multiplayerInstancesNote:
      '未来版本将支持同一 Rezvok Mega Mall 世界的多个同步实例，并共享统一的权威商城数据。',
    profileTitle: '玩家档案',
    profileSubtitle: '为当前设备自定义您的本地访客角色外观。',
    profileLocalNotice: '仅保存在当前浏览器本地 · 未同步至云端账号',
    saveProfile: '保存档案',
    profileSaved: '档案已保存到本地',
    resetDefaults: '恢复默认',
    settingsTitle: '设置',
    settingsSubtitle: '调整当前生效的图形、视角控制与启动器界面选项。',
    tabGraphics: '图形',
    tabAudio: '音频',
    tabControls: '控制',
    tabInterface: '界面',
    accountTitle: '账号 / 登录',
    accountSubtitle: '管理未来结账与账号同步功能的登录入口。',
    accountUnavailableHeading: 'Google 账号登录尚未配置',
    accountUnavailableDetail:
      '当前构建尚未配置身份验证服务。您可以继续以访客身份自由探索 Rezvok Mega Mall。',
    continueAsGuest: '以访客身份继续',
    loadingModuleTitle: '正在打开 Rezvok Mega Mall',
    loadingModuleDetail: '正在加载 Babylon.js 引擎与 3D 世界模块…',
    loadingEnteringDetail: '正在挂载 Rezvok World 视口…',
    returnToLauncher: '返回启动器',
  },
};

export const LANGUAGE_OPTIONS: ReadonlyArray<{
  readonly code: LauncherLanguage;
  readonly label: string;
}> = [
  { code: 'en', label: 'English' },
  { code: 'ms', label: 'Bahasa Melayu' },
  { code: 'zh', label: '简体中文' },
];
