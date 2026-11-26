export class FileStore {
  serverUrl = "http://localhost:9090/upload-image";

  async upload(file) {
    const fd = new FormData();
    fd.append("image", file );
    const res = await fetch(this.serverUrl, {
      method: "POST",
      body: fd,
    });
    if (res.ok) {
      return await res.text();
    } else {
      throw new Error(res.statusText);
    }
  }

  async delete(path) {
    console.warn("cannot delete file. Not implemented");
  }

  async getFile(path) {
    const response = await fetch(path);
    return await response.blob();
  }
}
