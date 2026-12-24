// 询盘与咨询弹窗共用的公开联系方式（纯配置，构建期与 Vue island 共用）。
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
