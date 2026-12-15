// A calculadora continua funcionando mesmo com o armazenamento bloqueado.
export function read(key: string) {
  try {
    return localStorage.getItem('cafe-na-medida:' + key);
  } catch {
    return null;
  }
}
export function save(key: string, value: string) {
  try {
    localStorage.setItem('cafe-na-medida:' + key, value);
    return true;
  } catch {
    return false;
  }
}
