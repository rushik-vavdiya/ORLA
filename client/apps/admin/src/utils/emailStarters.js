// Ready-written starting points, so a new template is never an empty page
const shopUrl = `${window.location.origin}/collection`

export const EMAIL_STARTERS = [
  {
    key: 'new-arrivals',
    label: 'New arrivals',
    hint: 'Show what has just come in',
    template: {
      name: 'New arrivals',
      subject: 'Just in at ORLA',
      heading: 'New pieces have arrived',
      message: 'Our independent makers have added new designs this week.\n\nHave a look before your size is gone.',
      buttonText: 'Shop new arrivals',
      buttonUrl: shopUrl
    }
  },
  {
    key: 'sale',
    label: 'Sale or offer',
    hint: 'Announce a discount',
    template: {
      name: 'Season sale',
      subject: 'A sale you may like',
      heading: 'Our season sale is on',
      message: 'Selected pieces are now at lower prices for a short time.\n\nTell your readers the dates and how much they save.',
      buttonText: 'See the offers',
      buttonUrl: shopUrl
    }
  },
  {
    key: 'welcome',
    label: 'Welcome',
    hint: 'Greet new subscribers',
    template: {
      name: 'Welcome',
      subject: 'Welcome to ORLA',
      heading: 'Good to have you here',
      message: 'Thank you for joining our newsletter.\n\nWe will write when there is something worth seeing: new makers, new pieces and the occasional offer.',
      buttonText: 'Start exploring',
      buttonUrl: shopUrl
    }
  },
  {
    key: 'blank',
    label: 'Blank',
    hint: 'Write everything yourself',
    template: { name: '', subject: '', heading: '', message: '', buttonText: '', buttonUrl: '' }
  }
]
