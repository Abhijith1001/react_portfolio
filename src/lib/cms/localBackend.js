/**
 * Local preview backend (development only, NEXT_PUBLIC_SKAPI_PROJECT_ID=local).
 *
 * Implements the small part of the Skapi client this site uses — login, getProfile,
 * logout, getConnectionInfo, getRecords, postRecord, deleteRecords — and keeps
 * everything in this browser's localStorage, files included (as data URLs).
 * It exists so the admin panel can be tried before a Skapi project is set up.
 * Nothing here is ever sent anywhere.
 */

const KEY = 'devos.localcms.v1';
const USER = { user_id: 'local-admin', email: 'admin@localhost', name: 'Local admin', access_group: 99 };

function read() {
  try {
    return JSON.parse(window.localStorage.getItem(KEY)) || { records: [], session: null };
  } catch {
    return { records: [], session: null };
  }
}

function write(state) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    const error = new Error('Browser storage is full.');
    error.code = 'QUOTA_EXCEEDED';
    throw error;
  }
}

const fail = (code, message) => {
  const error = new Error(message);
  error.code = code;
  return error;
};

const id = () => `local_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

function toDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

const groupOf = (g) => (g === 'public' || g === undefined ? 0 : g === 'authorized' ? 1 : g === 'admin' ? 99 : g);

export function createLocalBackend() {
  const delay = (v) => new Promise((r) => setTimeout(() => r(v), 120));

  return {
    local: true,

    async getConnectionInfo() {
      return delay({
        service_name: 'Local preview',
        conf: { freeze_database: true, require_login: false, prevent_signup: true, prevent_anonymous: true },
      });
    },

    async getProfile() {
      return delay(read().session);
    },

    async login({ email, password }) {
      if (!email || !password || password.length < 6) throw fail('INCORRECT_USERNAME_OR_PASSWORD', 'Wrong email or password.');
      const state = read();
      state.session = { ...USER, email };
      write(state);
      return delay(state.session);
    },

    async logout() {
      const state = read();
      state.session = null;
      write(state);
      return delay('SUCCESS: The user has been logged out.');
    },

    async getRecords(query = {}, options = {}) {
      const { records } = read();
      let list = records;
      if (query.record_id) list = list.filter((r) => r.record_id === query.record_id);
      else if (query.unique_id) list = list.filter((r) => r.unique_id === query.unique_id);
      else if (query.table) list = list.filter((r) => r.table.name === query.table.name && r.table.access_group === groupOf(query.table.access_group));
      list = [...list].sort((a, b) => (options.ascending === false ? b.uploaded - a.uploaded : a.uploaded - b.uploaded));
      if (options.fetchMore) list = [];
      return delay({ list, startKey: 'end', endOfList: true, startKeyHistory: [] });
    },

    async postRecord(data, config = {}, files = []) {
      const state = read();
      if (!state.session) throw fail('INVALID_REQUEST', 'Sign in first.');
      const now = Date.now();
      let record = config.record_id
        ? state.records.find((r) => r.record_id === config.record_id || r.unique_id === config.record_id)
        : null;
      if (config.record_id && !record) throw fail('NOT_EXISTS', 'Record does not exist.');
      if (!record) {
        if (!config.table?.name) throw fail('INVALID_PARAMETER', 'table.name is required.');
        if (config.unique_id && state.records.some((r) => r.unique_id === config.unique_id)) {
          throw fail('EXISTS', `Unique ID "${config.unique_id}" is already in use.`);
        }
        record = {
          record_id: id(),
          unique_id: config.unique_id || undefined,
          user_id: state.session.user_id,
          uploaded: now,
          updated: now,
          referenced_count: 0,
          table: { name: config.table.name, access_group: groupOf(config.table.access_group) },
          data: null,
          tags: [],
          bin: {},
          readonly: false,
        };
        state.records.push(record);
      }
      if (data !== undefined) record.data = data;
      if (config.table?.access_group !== undefined) record.table.access_group = groupOf(config.table.access_group);
      if (config.tags !== undefined) record.tags = config.tags || [];
      record.updated = now;

      const remove = new Set((config.remove_bin || []).map((f) => (typeof f === 'string' ? f : f.path)));
      if (remove.size) {
        for (const key of Object.keys(record.bin)) {
          record.bin[key] = record.bin[key].filter((f) => !remove.has(f.path));
          if (!record.bin[key].length) delete record.bin[key];
        }
      }
      for (const { name, file } of files || []) {
        const url = await toDataUrl(file);
        const entry = { access_group: 0, filename: file.name, url, path: `${record.record_id}/${name}/${id()}/${file.name}`, size: file.size, uploaded: now };
        record.bin[name] = [...(record.bin[name] || []), entry];
      }
      write(state);
      return delay(structuredClone(record));
    },

    async deleteRecords({ record_id, unique_id }) {
      const state = read();
      if (!state.session) throw fail('INVALID_REQUEST', 'Sign in first.');
      const ids = new Set([record_id, unique_id].flat().filter(Boolean));
      state.records = state.records.filter((r) => !ids.has(r.record_id) && !ids.has(r.unique_id));
      write(state);
      return delay('SUCCESS: records are being deleted. please give some time to finish the process.');
    },
  };
}
