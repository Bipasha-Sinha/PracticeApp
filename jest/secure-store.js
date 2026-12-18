// In-memory stand-in for expo-secure-store in tests. Call __reset() in beforeEach.
const items = new Map();

const getItemAsync = jest.fn(async (key) => (items.has(key) ? items.get(key) : null));
const setItemAsync = jest.fn(async (key, value) => {
  items.set(key, value);
});
const deleteItemAsync = jest.fn(async (key) => {
  items.delete(key);
});

function __reset() {
  items.clear();
  for (const fn of [getItemAsync, setItemAsync, deleteItemAsync]) fn.mockClear();
  getItemAsync.mockImplementation(async (key) => (items.has(key) ? items.get(key) : null));
  setItemAsync.mockImplementation(async (key, value) => {
    items.set(key, value);
  });
  deleteItemAsync.mockImplementation(async (key) => {
    items.delete(key);
  });
}

module.exports = { getItemAsync, setItemAsync, deleteItemAsync, __items: items, __reset };
