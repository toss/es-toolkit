import { type DefaultTheme, defineConfig } from 'vitepress';
import { buildFlavorSidebar, type SidebarLabels } from './libs/buildFlavorSidebar.mts';

const labels: SidebarLabels = {
  guide: 'ガイド',
  reference: 'リファレンス',
  guideItems: {
    introduction: '紹介',
    installation: 'インストールと使用方法',
    bundleSize: 'バンドルサイズ',
    performance: 'パフォーマンス',
    browserSupport: 'ブラウザサポート',
    environmentSupport: 'ブラウザと Node.js のサポート',
    bundlerPlugin: 'バンドラープラグイン',
    aiIntegration: 'AI 連携',
  },
  categories: {
    array: '配列',
    bigint: 'BigInt',
    function: '関数',
    iterator: 'Iterator',
    map: 'Map',
    math: '数学',
    object: 'オブジェクト',
    predicate: '述語',
    promise: 'Promise',
    'query-string': 'クエリ文字列',
    set: 'Set',
    string: '文字列',
    util: 'ユーティリティ',
    error: 'エラー',
    'types:objects': 'オブジェクト',
    'types:values': '値',
    'types:predicate': '型の判定',
  },
};

export const ja = defineConfig({
  lang: 'ja',
  description: '高速なパフォーマンスと小さなバンドルサイズを持つ最先端のJavaScriptユーティリティライブラリ',

  themeConfig: {
    darkModeSwitchLabel: 'ダークモード',

    nav: nav(),

    sidebar: buildFlavorSidebar({ locale: 'ja', labels }),

    editLink: {
      pattern: 'https://github.com/toss/es-toolkit/edit/main/docs/:path',
      text: 'GitHubで編集する',
    },

    footer: {
      message: 'MIT ライセンスの下で配布されています。',
      copyright: `Copyright © ${new Date().getFullYear()} Viva Republica, Inc.`,
    },
  },
});

function nav(): DefaultTheme.NavItem[] {
  return [
    { text: 'ホーム', link: '/ja' },
    { text: '導入', link: '/ja/intro' },
    { text: 'リファレンス', link: '/ja/reference/array/at' },
    { text: 'Lodash 互換性', link: '/ja/compat/intro' },
    { text: 'プレイグラウンド', link: '/ja/playground' },
  ];
}

export const search: DefaultTheme.LocalSearchOptions['locales'] = {
  ja: {
    translations: {
      button: {
        buttonText: '検索',
        buttonAriaLabel: '検索',
      },
      modal: {
        backButtonTitle: '戻る',
        displayDetails: '詳細を表示',
        footer: {
          closeKeyAriaLabel: '閉じる',
          closeText: '閉じる',
          navigateDownKeyAriaLabel: '下へ',
          navigateText: '移動',
          navigateUpKeyAriaLabel: '上へ',
          selectKeyAriaLabel: '選択',
          selectText: '選択',
        },
        noResultsText: '検索結果が見つかりませんでした。',
        resetButtonTitle: 'すべてクリア',
      },
    },
  },
};
