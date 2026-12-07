/**
 * 刻意保持 Taro 官方 init 的默认配置：
 * 只有 pages + window，没有 tabBar、没有自定义导航栏、
 * 没有 transparentTitle / titlePenetrate。
 */
export default {
  pages: ['pages/index/index'],
  window: {
    backgroundTextStyle: 'light',
    navigationBarBackgroundColor: '#fff',
    navigationBarTitleText: 'repro',
    navigationBarTextStyle: 'black',
  },
}
