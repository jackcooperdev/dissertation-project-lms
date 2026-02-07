import { TestBed } from '@angular/core/testing';
import { StorageService } from './storage.service';

describe('StorageService', () => {
  let service: StorageService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [StorageService]
    });

    service = TestBed.inject(StorageService);
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  // -----------------------------
  // set()
  // -----------------------------
  it('should store a value in localStorage', () => {
    const key = 'test-key';
    const value = { id: 1, name: 'Test' };

    service.set(key, value);

    const stored = localStorage.getItem(key);
    expect(stored).toBe(JSON.stringify(value));
  });

  // -----------------------------
  // get()
  // -----------------------------
  it('should retrieve a stored value', () => {
    const key = 'test-key';
    const value = { id: 2, role: 'student' };

    localStorage.setItem(key, JSON.stringify(value));

    const result = service.get<typeof value>(key);
    expect(result).toEqual(value);
  });

  it('should return null when key does not exist', () => {
    const result = service.get('missing-key');
    expect(result).toBeNull();
  });

  // -----------------------------
  // remove()
  // -----------------------------
  it('should remove a value from localStorage', () => {
    const key = 'remove-key';

    localStorage.setItem(key, JSON.stringify('data'));
    service.remove(key);

    expect(localStorage.getItem(key)).toBeNull();
  });
});
