import { type DefaultTheme, defineConfig } from 'vitepress';
import { buildFlavorSidebar, type SidebarLabels } from './libs/buildFlavorSidebar.mts';

const labels: SidebarLabels = {
  guide: '가이드',
  reference: '레퍼런스',
  guideItems: {
    introduction: '소개',
    installation: '설치 및 사용 방법',
    bundleSize: '번들 사이즈',
    performance: '성능',
    browserSupport: '브라우저 지원',
    environmentSupport: '브라우저 및 Node.js 지원',
    bundlerPlugin: '번들러 플러그인',
    aiIntegration: 'AI 활용',
  },
  categories: {
    array: '배열',
    bigint: 'BigInt',
    function: '함수',
    iterator: 'Iterator',
    map: 'Map',
    math: '숫자',
    object: '객체',
    predicate: '타입 가드',
    promise: 'Promise',
    'query-string': '쿼리 문자열',
    set: 'Set',
    string: '문자열',
    util: '유틸리티',
    error: '에러',
    'types:objects': '객체',
    'types:values': '값',
    'types:predicate': '타입 판정',
  },
};

export const ko = defineConfig({
  lang: 'ko',
  description: '빠른 성능, 작은 번들 사이즈를 가지는 현대적인 JavaScript 유틸리티 라이브러리',

  themeConfig: {
    darkModeSwitchLabel: '다크 모드',

    nav: nav(),

    sidebar: buildFlavorSidebar({ locale: 'ko', labels }),

    editLink: {
      pattern: 'https://github.com/toss/es-toolkit/edit/main/docs/:path',
      text: 'GitHub에서 수정하기',
    },

    footer: {
      message: 'MIT 라이선스에 따라 배포됩니다.',
      copyright: `Copyright © ${new Date().getFullYear()} Viva Republica, Inc.`,
    },
  },
});

function nav(): DefaultTheme.NavItem[] {
  return [
    { text: '홈', link: '/ko' },
    { text: '소개', link: '/ko/intro' },
    { text: '레퍼런스', link: '/ko/reference/array/at' },
    { text: 'Lodash 호환성', link: '/ko/compat/intro' },
    { text: '플레이그라운드', link: '/ko/playground' },
  ];
}

export const search: DefaultTheme.LocalSearchOptions['locales'] = {
  ko: {
    translations: {
      button: {
        buttonText: '검색',
        buttonAriaLabel: '검색',
      },
      modal: {
        backButtonTitle: '뒤로가기',
        displayDetails: '더보기',
        footer: {
          closeKeyAriaLabel: '닫기',
          closeText: '닫기',
          navigateDownKeyAriaLabel: '아래로',
          navigateText: '이동',
          navigateUpKeyAriaLabel: '위로',
          selectKeyAriaLabel: '선택',
          selectText: '선택',
        },
        noResultsText: '검색 결과를 찾지 못했어요.',
        resetButtonTitle: '모두 지우기',
      },
    },
  },
};
