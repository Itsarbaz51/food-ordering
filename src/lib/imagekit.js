import ImageKit from "imagekit";

const imagekit = new ImageKit({
  publicKey: process.env.IMAGEKIT_PUBLIC_KEY,
  privateKey: process.env.IMAGEKIT_PRIVATE_KEY,
  urlEndpoint: process.env.IMAGEKIT_URL_ENDPOINT,
});

export async function deleteImageKitFiles(images = []) {
  const fileIds = [];
  for (const image of images) {
    const directFileId = typeof image === "string" ? "" : image?.fileId;
    if (directFileId && directFileId !== "legacy") {
      fileIds.push(directFileId);
      continue;
    }
    const url = typeof image === "string" ? image : image?.url;
    if (!url) continue;
    try {
      const fileId = await findFileIdByUrl(url);
      if (fileId) fileIds.push(fileId);
    } catch (error) {
      console.error("Unable to resolve ImageKit fileId for deletion:", error.message);
    }
  }

  const results = await Promise.allSettled([...new Set(fileIds)].map((fileId) => imagekit.deleteFile(fileId)));
  results.forEach((result, index) => {
    if (result.status === "rejected") console.error(`Unable to delete ImageKit file ${[...new Set(fileIds)][index]}:`, result.reason?.message || result.reason);
  });
}

async function findFileIdByUrl(url) {
  const target = new URL(url);
  const endpoint = new URL(process.env.IMAGEKIT_URL_ENDPOINT);
  const endpointPath = endpoint.pathname.replace(/\/$/, "");
  const relativePath = decodeURIComponent(target.pathname).startsWith(endpointPath)
    ? decodeURIComponent(target.pathname).slice(endpointPath.length)
    : decodeURIComponent(target.pathname);
  const slashIndex = relativePath.lastIndexOf("/");
  const folder = slashIndex > 0 ? relativePath.slice(0, slashIndex) : "/";
  const files = await imagekit.listFiles({ path: folder, limit: 100 });
  const targetPath = relativePath.replace(/^\//, "");
  const targetUrl = `${target.origin}${target.pathname}`;
  const match = files.find((file) => file.filePath === targetPath || file.filePath === relativePath || `${new URL(file.url).origin}${new URL(file.url).pathname}` === targetUrl);
  return match?.fileId || "";
}

export default imagekit;
