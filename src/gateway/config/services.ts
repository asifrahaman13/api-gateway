import * as fs from 'fs';
import * as path from 'path';
import * as yaml from 'js-yaml';

export interface ServiceConfig {
  name: string;
  baseUrl: string;
  path: string;
  requiresAuth?: boolean;
}

interface ServicesConfig {
  services: ServiceConfig[];
}

let servicesCache: ServiceConfig[] | null = null;

const loadServices = (): ServiceConfig[] => {
  if (servicesCache) {
    return servicesCache;
  }

  try {
    const configPath = path.join(__dirname, 'services.yaml');
    const fileContents = fs.readFileSync(configPath, 'utf8');
    const config = yaml.load(fileContents) as ServicesConfig;
    servicesCache = config.services || [];
    return servicesCache;
  } catch (error) {
    console.error('Error loading services configuration:', error);
    return [];
  }
};

export const services: ServiceConfig[] = loadServices();

export const reloadServices = (): void => {
  servicesCache = null;
  const reloaded = loadServices();
  services.splice(0, services.length, ...reloaded);
};

export const getServiceByPath = (path: string): ServiceConfig | undefined => {
  const normalizedPath = path.startsWith('/api') ? path : `/api${path}`;
  return services.find(service => normalizedPath.startsWith(service.path));
};
