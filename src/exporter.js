import fs from 'fs/promises';
import path from 'path';
import { createObjectCsvWriter } from 'csv-writer';

export async function exportToJSON(data, filename, type) {
  const dir = './data';
  await fs.mkdir(dir, { recursive: true });

  const filepath = path.join(dir, `${filename}_${type}_${Date.now()}.json`);
  await fs.writeFile(filepath, JSON.stringify(data, null, 2));

  return filepath;
}

export async function exportToCSV(data, filename, type) {
  const dir = './data';
  await fs.mkdir(dir, { recursive: true });

  const filepath = path.join(dir, `${filename}_${type}_${Date.now()}.csv`);

  const csvWriter = createObjectCsvWriter({
    path: filepath,
    header: [
      { id: 'username', title: 'Username' },
      { id: 'name', title: 'Name' }
    ]
  });

  await csvWriter.writeRecords(data);

  return filepath;
}