import { Resolver } from 'dns/promises';
import mongoose from 'mongoose';
import { env } from '../config/env.js';

const PUBLIC_DNS_SERVERS = ['8.8.8.8', '1.1.1.1'];
const LOCAL_MONGO_URI_PATTERN = /^mongodb:\/\/(127\.0\.0\.1|localhost):27017/i;

const isAtlasSrvUri = (uri) => uri.startsWith('mongodb+srv://');

const buildAtlasStandardUri = async (mongoUri) => {
  const url = new URL(mongoUri);
  const resolver = new Resolver();
  resolver.setServers(PUBLIC_DNS_SERVERS);

  const srvRecords = await resolver.resolveSrv(`_mongodb._tcp.${url.hostname}`);
  if (!srvRecords.length) {
    throw new Error('No MongoDB Atlas SRV records were found for the configured cluster.');
  }

  const txtRecords = await resolver.resolveTxt(url.hostname).catch(() => []);
  const queryParams = new URLSearchParams(url.search);

  for (const recordSet of txtRecords) {
    const txtValue = recordSet.join('');
    const txtParams = new URLSearchParams(txtValue);

    for (const [key, value] of txtParams.entries()) {
      if (!queryParams.has(key)) {
        queryParams.set(key, value);
      }
    }
  }

  if (!queryParams.has('tls') && !queryParams.has('ssl')) {
    queryParams.set('tls', 'true');
  }

  const credentials = url.username
    ? `${encodeURIComponent(url.username)}:${encodeURIComponent(url.password)}@`
    : '';

  const hosts = srvRecords
    .sort((left, right) => left.name.localeCompare(right.name))
    .map((record) => `${record.name}:${record.port}`)
    .join(',');

  const databasePath = url.pathname && url.pathname !== '/' ? url.pathname : '';
  const queryString = queryParams.toString();

  return `mongodb://${credentials}${hosts}${databasePath}${queryString ? `?${queryString}` : ''}`;
};

const resolveMongoConnectionUri = async (mongoUri) => {
  if (LOCAL_MONGO_URI_PATTERN.test(mongoUri)) {
    throw new Error(
      'Local MongoDB URI detected in backend/.env. Replace MONGODB_URI with your MongoDB Atlas URI.'
    );
  }

  if (!isAtlasSrvUri(mongoUri)) {
    return mongoUri;
  }

  return buildAtlasStandardUri(mongoUri);
};

export const connectDatabase = async () => {
  if (!env.MONGODB_URI) {
    throw new Error('MONGODB_URI is not defined in the environment variables.');
  }

  mongoose.set('strictQuery', true);

  const resolvedUri = await resolveMongoConnectionUri(env.MONGODB_URI);

  const connection = await mongoose.connect(resolvedUri, {
    serverSelectionTimeoutMS: 15000
  });

  console.log(`MongoDB connected: ${connection.connection.host}`);
  return connection;
};
