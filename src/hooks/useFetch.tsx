import { useCallback } from 'react';
import Papa from 'papaparse';
import type { RowData } from '../../public/data/types';

type Callback = (data: RowData[]) => void;

const useFetch = () => {
  const fetchCsvData = useCallback(async (filePath: string, callback: Callback) => {
    const response = await fetch(filePath);
    if (!response.ok) throw new Error(`Data request failed (${response.status}).`);

    // Read the complete response. A single stream read can stop halfway through a large CSV.
    const csvString = await response.text();
    const { data, errors } = Papa.parse<Record<string, unknown>>(csvString, {
      header: true,
      dynamicTyping: true,
      skipEmptyLines: true,
    });
    if (errors.length && data.length === 0) throw new Error('The matchup file could not be parsed.');

    const rows = data.map((item) => {
      const sanitized: Record<string, unknown> = {};
      for (const [key, value] of Object.entries(item)) sanitized[key.replace(/(\s|-)+/g, '_')] = value;
      return sanitized as unknown as RowData;
    });
    callback(rows);
  }, []);

  return { fetchCsvData };
};

export default useFetch;
