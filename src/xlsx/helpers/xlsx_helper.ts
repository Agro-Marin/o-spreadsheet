import { XLSXImportFile, XLSXXmlDocuments } from "../../types/xlsx";
import { CONTENT_TYPES_FILE } from "../constants";
import { XLSXExportFile, XLSXExportXMLFile } from "./../../types/xlsx";

export function getXLSXFilesOfType(contentType: string, xmls: XLSXXmlDocuments): XLSXImportFile[] {
  const paths = getPathsOfContent(contentType, xmls);
  return getXlsxFile(paths, xmls);
}

/**
 * Return whether an exported file is an XML file or other kinds of file (e.g. image)
 */
export function isXLSXExportXMLFile(file: XLSXExportFile): file is XLSXExportXMLFile {
  return "content" in file;
}

function getXlsxFile(files: string[], xmls: XLSXXmlDocuments): XLSXImportFile[] {
  const ret: XLSXImportFile[] = [];
  for (const file of files) {
    const rels = getRelationFile(file, xmls);
    ret.push({
      file: { fileName: file, xml: xmls[file] },
      rels: rels ? { fileName: rels, xml: xmls[rels] } : undefined,
    });
  }
  return ret;
}

function getPathsOfContent(contentType: string, xmls: XLSXXmlDocuments): string[] {
  const xml = xmls[CONTENT_TYPES_FILE];

  const sheetItems = xml.querySelectorAll(`Override[ContentType="${contentType}"]`);

  const paths: string[] = [];
  for (const item of sheetItems) {
    const file = item?.attributes["PartName"].value;
    paths.push(file.substring(1));
  }

  return paths;
}

function getRelationFile(file: string, xmls: XLSXXmlDocuments): string | undefined {
  if (file === CONTENT_TYPES_FILE) {
    return "_rels/.rels";
  }

  let relsFile: string | undefined = "";
  const pathParts = file.split("/");
  for (let i = 0; i < pathParts.length - 1; i++) {
    relsFile += pathParts[i] + "/";
  }
  relsFile += "_rels/";
  relsFile += pathParts[pathParts.length - 1] + ".rels";

  if (!xmls[relsFile]) {
    relsFile = undefined;
  }

  return relsFile;
}
