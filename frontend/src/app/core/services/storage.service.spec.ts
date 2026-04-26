import { StorageService } from './storage.service';

describe('StorageService', () => {
  let service: StorageService;

  beforeEach(() => {
    service = new StorageService();
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('should store value in localStorage as JSON string', () => {
    const key = 'testKey';
    const value = { name: 'Jack' };

    service.set(key, value);

    const stored = localStorage.getItem(key);
    expect(stored).toBe(JSON.stringify(value));
  });

  it('should retrieve and parse value from localStorage', () => {
    const key = 'testKey';
    const value = { name: 'Jack' };

    localStorage.setItem(key, JSON.stringify(value));

    const result = service.get<typeof value>(key);

    expect(result).toEqual(value);
  });

  it('should return null if key does not exist', () => {
    const result = service.get('missingKey');
    expect(result).toBeNull();
  });

  it('should remove item from localStorage', () => {
    const key = 'testKey';
    localStorage.setItem(key, 'value');

    service.remove(key);

    expect(localStorage.getItem(key)).toBeNull();
  });

  it('should overwrite existing value', () => {
    const key = 'testKey';

    service.set(key, { a: 1 });
    service.set(key, { a: 2 });

    const result = service.get<any>(key);

    expect(result).toEqual({ a: 2 });
  });

});
