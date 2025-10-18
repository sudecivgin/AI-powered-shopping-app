import type { AxiosInstance } from 'axios';
import MockAdapter from 'axios-mock-adapter';

export function register(api: AxiosInstance) {
  const mock = new MockAdapter(api, { delayResponse: 600 });

  mock.onPost('/api/authentication/login').reply(_config => {
    return [
      200,
      {
        accessToken: 'demo-access',
        refreshToken: 'demo-refresh',
        user: { id: '1', email: 'demo@demo.com', firstName: 'Demo', lastName: 'User' },
      },
    ];
  });

  mock.onPost('/api/authentication').reply(() => [
    200,
    {
      accessToken: 'demo-access',
      refreshToken: 'demo-refresh',
      user: { id: '2', email: 'new@user.com' },
    },
  ]);

  mock.onPost('/api/authentication/refresh').reply(() => [
    200,
    { accessToken: 'demo-access-2', refreshToken: 'demo-refresh-2' },
  ]);
}

export default { register };
