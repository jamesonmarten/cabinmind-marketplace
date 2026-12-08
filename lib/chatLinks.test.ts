import { isLocalLink, linkify } from './chatLinks';

describe('linkify', () => {
  it('turns markdown links into labelled links', () => {
    expect(linkify('Try the [free demo](https://products.devcabin.tech/demo) today.')).toEqual([
      { type: 'text', text: 'Try the ' },
      { type: 'link', text: 'free demo', href: 'https://products.devcabin.tech/demo' },
      { type: 'text', text: ' today.' },
    ]);
  });

  it('links bare URLs without swallowing trailing punctuation', () => {
    expect(linkify('Visit https://devcabin.tech/contact.')).toEqual([
      { type: 'text', text: 'Visit ' },
      { type: 'link', text: 'https://devcabin.tech/contact', href: 'https://devcabin.tech/contact' },
      { type: 'text', text: '.' },
    ]);
  });

  it('turns email addresses into mailto links', () => {
    expect(linkify('Email info@devcabin.tech, please')).toEqual([
      { type: 'text', text: 'Email ' },
      { type: 'link', text: 'info@devcabin.tech', href: 'mailto:info@devcabin.tech' },
      { type: 'text', text: ', please' },
    ]);
  });

  it('leaves unsafe schemes as plain text', () => {
    const text = 'Click [here](javascript:alert(1)) now';
    expect(linkify(text)).toEqual([{ type: 'text', text }]);
  });
});

describe('isLocalLink', () => {
  it('keeps same-site, mailto and tel links local', () => {
    expect(isLocalLink('https://devcabin.tech/contact', 'https://devcabin.tech/')).toBe(true);
    expect(isLocalLink('mailto:info@devcabin.tech', null)).toBe(true);
    expect(isLocalLink('tel:2622350027', null)).toBe(true);
  });

  it('treats other sites as external', () => {
    expect(isLocalLink('https://products.devcabin.tech/demo', 'https://devcabin.tech')).toBe(false);
    expect(isLocalLink('https://devcabin.tech', '')).toBe(false);
  });
});
