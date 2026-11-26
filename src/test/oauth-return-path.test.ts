import { describe, expect, it } from 'vitest';
import { oauthReturnPath } from '../lib/oauth-return-path';

describe('OAuth local return boundary', () => {
  it('preserves consent authorization, query and fragment', () => {
    expect(oauthReturnPath('/.lovable/oauth/consent?authorization_id=abc&x=1#decision')).toBe('/.lovable/oauth/consent?authorization_id=abc&x=1#decision');
  });
  it.each(['//outside.invalid', '/\\outside.invalid/', 'https://outside.invalid', '/\nother', null])('rejects unsafe return %s', value => {
    expect(oauthReturnPath(value)).toBe('/');
  });
});