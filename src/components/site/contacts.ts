// 门户公共联系方式与外部链接（构建期组件与 Vue islands 共用的纯常量）。
export const portalPhones = [
  { href: 'tel:+8613352891859', local: '13352891859', international: '+86 133 5289 1859' }
] as const

export const portalWhatsApp = {
  name: 'Harry',
  displayNumber: '+86 158 4504 8401',
  href: 'https://wa.me/message/2RINNWX3URT6M1',
  qr: '/images/whatsapp-harry.png'
} as const

export const portalEmail = 'hrwai001@heruntianxia.cn'
export const portalWechatQr = '/images/公众号.png'
export const externalMallUrl = 'https://mall.gccsmile.com/'