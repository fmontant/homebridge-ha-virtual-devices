import type {
  ClimateAccessory,
} from '../accessories/climateAccessory.js';

import type {
  API,
  Logging,
  PlatformAccessory,
} from 'homebridge';

import {
  DisplayNameFormatter,
} from '../utils/displayNameFormatter.js';
import {
  normalizeTemperature,
} from '../homeassistant/temperatureConverter.js';

import {
  CatalogDeviceState,
} from '../catalog/catalogDevice.js';

import type {
  CatalogDevice,
} from '../catalog/catalogDevice.js';

import type {
  PublishedClimateDevice,
} from '../models/publishedClimateDevice.js';

import type {
  CatalogSynchronizationResult,
} from '../catalog/catalogSynchronizationResult.js';

import type {
  DeviceCatalog,
} from '../catalog/deviceCatalog.js';

import type {
  AccessoryFactory,
} from '../factories/accessoryFactory.js';

import type {
  ClimateDevice,
} from '../models/climateDevice.js';

import {
  PLATFORM_NAME,
  PLUGIN_NAME,
} from '../settings.js';

import type {
  CatalogManager,
} from './catalogManager.js';

import {
  AccessoryEntityIndex,
} from './accessoryEntityIndex.js';

export class AccessoryManager {
  private readonly activeAccessoryUUIDs =
    new Set<string>();

  private readonly entityIndex =
    new AccessoryEntityIndex();

  private readonly climateAccessoriesByDeviceId =
    new Map<string, ClimateAccessory>();

  constructor(
    private readonly api: API,
    private readonly log: Logging,
    private readonly accessoryFactory:
      AccessoryFactory,
    private readonly accessories:
      Map<string, PlatformAccessory>,
    private readonly catalogManager:
      CatalogManager,
  ) { }

  public restoreClimateAccessories(
    climateDevices: PublishedClimateDevice[],
    deviceCatalog: DeviceCatalog,
  ): void {
    this.clearDiscoveryState(
      'home-assistant',
    );
    let publishedDeviceCount = 0;
    let unpublishedDeviceCount = 0;
    let missingDeviceCount = 0;

    for (
      const climateDevice
      of climateDevices
    ) {
      const catalogDevice =
        deviceCatalog.get(
          climateDevice.id,
        );

      if (!catalogDevice) {
        this.log.warn(
          `Appareil absent du catalogue : ${climateDevice.name}`,
        );

        continue;
      }

      if (
        !deviceCatalog.shouldPublish(
          climateDevice.id,
        )
      ) {
        this.removeClimateAccessory(
          climateDevice.id,
        );

        unpublishedDeviceCount += 1;

        this.log.info(
          `Appareil non publié selon les préférences : ${catalogDevice.name}`,
        );

        continue;
      }

      const publishedDevice =
        this.createPublishedClimateDevice(
          climateDevice,
          catalogDevice,
        );

      this.registerClimateAccessory(
        publishedDevice,
      );

      publishedDeviceCount += 1;
    }

    for (
      const catalogDevice
      of deviceCatalog.getAll()
    ) {
      if (
        catalogDevice.state !==
        CatalogDeviceState.Missing ||
        !deviceCatalog.shouldPublish(
          catalogDevice.id,
        )
      ) {
        continue;
      }

      if (
        this.markClimateAccessoryMissing(
          catalogDevice.id,
        )
      ) {
        missingDeviceCount += 1;
      }
    }

    this.removeObsoleteAccessories();

    this.log.info(
      `${publishedDeviceCount} accessoires climatiques restaurés`,
    );

    if (
      unpublishedDeviceCount > 0
    ) {
      this.log.info(
        `${unpublishedDeviceCount} appareils non publiés selon les préférences`,
      );
    }

    if (
      missingDeviceCount > 0
    ) {
      this.log.info(
        `${missingDeviceCount} accessoires climatiques manquants conservés`,
      );
    }
  }

  public applyCatalogDevice(
    climateDevice: PublishedClimateDevice,
    catalogDevice: CatalogDevice,
    deviceCatalog: DeviceCatalog,
  ): void {
    if (
      !deviceCatalog.shouldPublish(
        catalogDevice.id,
      )
    ) {
      this.removeClimateAccessory(
        catalogDevice.id,
      );

      this.log.info(
        `Appareil non publié selon les préférences : ${catalogDevice.name}`,
      );

      return;
    }

    const publishedDevice =
      this.createPublishedClimateDevice(
        climateDevice,
        catalogDevice,
      );

    this.registerClimateAccessory(
      publishedDevice,
    );

    this.log.info(
      `Préférences appliquées à la tuile : ${catalogDevice.name}`,
    );
  }

  public applyClimateSynchronization(
    climateDevices: PublishedClimateDevice[],
    synchronizationResult:
      CatalogSynchronizationResult,
    deviceCatalog: DeviceCatalog,
  ): void {
    const climateDevicesById =
      this.indexClimateDevices(
        climateDevices,
      );

    const devicesToProcess =
      new Map(
        [
          ...synchronizationResult.added,
          ...synchronizationResult.updated,
        ]
          .map(catalogDevice => [
            catalogDevice.id,
            catalogDevice,
          ]),
      );

    let publishedDeviceCount = 0;
    let unpublishedDeviceCount = 0;
    let missingDeviceCount = 0;

    for (
      const catalogDevice
      of devicesToProcess.values()
    ) {
      const climateDevice =
        climateDevicesById.get(
          catalogDevice.id,
        );

      if (!climateDevice) {
        this.log.warn(
          `Appareil absent des données climatiques : ${catalogDevice.name}`,
        );

        continue;
      }

      if (
        !deviceCatalog.shouldPublish(
          catalogDevice.id,
        )
      ) {
        this.removeClimateAccessory(
          catalogDevice.id,
        );

        unpublishedDeviceCount += 1;

        this.log.info(
          `Appareil non publié selon les préférences : ${catalogDevice.name}`,
        );

        continue;
      }

      const publishedDevice =
        this.createPublishedClimateDevice(
          climateDevice,
          catalogDevice,
        );

      this.registerClimateAccessory(
        publishedDevice,
      );

      publishedDeviceCount += 1;
    }

    for (
      const missingDevice
      of synchronizationResult.missing
    ) {
      if (
        !deviceCatalog.shouldPublish(
          missingDevice.id,
        )
      ) {
        this.removeClimateAccessory(
          missingDevice.id,
        );

        unpublishedDeviceCount += 1;

        continue;
      }

      if (
        this.markClimateAccessoryMissing(
          missingDevice.id,
        )
      ) {
        missingDeviceCount += 1;
      }
    }

    this.logClimateSynchronizationSummary(
      publishedDeviceCount,
      unpublishedDeviceCount,
      missingDeviceCount,
    );
  }

  public registerClimateAccessory(
    device: PublishedClimateDevice,
  ): void {
    const uuid =
      this.getClimateAccessoryUUID(
        device.id,
      );

    this.activeAccessoryUUIDs.add(
      uuid,
    );

    this.entityIndex.removeAccessory(
      uuid,
    );

    let accessory =
      this.accessories.get(
        uuid,
      );

    if (accessory) {
      this.log.info(
        `Restauration de la tuile : ${device.name}`,
      );

      accessory.displayName =
        device.name;

      accessory.context.device =
        device;

      accessory
        .getService(
          this.api.hap.Service
            .AccessoryInformation,
        )
        ?.setCharacteristic(
          this.api.hap.Characteristic.Name,
          device.name,
        );

      this.api.updatePlatformAccessories([
        accessory,
      ]);
    } else {
      this.log.info(
        `Création de la tuile : ${device.name}`,
      );

      accessory =
        new this.api.platformAccessory(
          device.name,
          uuid,
        );

      accessory.context.device =
        device;

      this.api.registerPlatformAccessories(
        PLUGIN_NAME,
        PLATFORM_NAME,
        [accessory],
      );

      this.accessories.set(
        accessory.UUID,
        accessory,
      );
    }

    const climateAccessory =
      this.accessoryFactory
        .createClimateAccessory(
          device,
          accessory,
        );

    this.climateAccessoriesByDeviceId.set(
      device.id,
      climateAccessory,
    );

    for (
      const entityId
      of this.getClimateEntityIds(
        device,
      )
    ) {
      this.entityIndex.register(
        entityId,
        device.id,
        uuid,
        climateAccessory,
      );
    }
  }

  public removeClimateAccessory(
    deviceId: string,
  ): boolean {
    const uuid =
      this.getClimateAccessoryUUID(
        deviceId,
      );

    const accessory =
      this.accessories.get(
        uuid,
      );

    this.activeAccessoryUUIDs.delete(
      uuid,
    );

    this.entityIndex.removeAccessory(
      uuid,
    );

    this.climateAccessoriesByDeviceId.delete(
      deviceId,
    );

    if (!accessory) {
      return false;
    }

    this.log.info(
      `Suppression de la tuile : ${accessory.displayName}`,
    );

    this.api.unregisterPlatformAccessories(
      PLUGIN_NAME,
      PLATFORM_NAME,
      [accessory],
    );

    this.accessories.delete(
      uuid,
    );

    return true;
  }

  public markMissingHomeAssistantEntities(
    presentEntityIds: ReadonlySet<string>,
  ): void {
    let count = 0;

    for (const accessory of this.accessories.values()) {
      const device =
        accessory.context.device as
          ClimateDevice | undefined;

      if (
        !device ||
        device.source === 'matter' ||
        (
          device.source !== 'home-assistant' &&
          typeof device.temperatureEntity !== 'string'
        )
      ) {
        continue;
      }

      for (const entityId of [
        device.temperatureEntity,
        device.humidityEntity,
        device.batteryEntity,
      ]) {
        if (
          typeof entityId !== 'string' ||
          presentEntityIds.has(entityId)
        ) {
          continue;
        }

        if (this.updateAvailability(entityId, false)) {
          count += 1;
        }
      }
    }

    if (count > 0) {
      this.log.warn(
        `${count} entités Home Assistant absentes de la réponse REST`,
      );
    }
  }

  public markHomeAssistantUnavailable():
    void {
    let count = 0;

    const characteristic =
      this.api.hap.Characteristic;

    for (const accessory of this.accessories.values()) {
      const device =
        accessory.context.device as
          ClimateDevice | undefined;

      if (
        !device ||
        device.source === 'matter' ||
        (
          device.source !== 'home-assistant' &&
          typeof device.temperatureEntity !== 'string'
        )
      ) {
        continue;
      }

      const service =
        accessory.getService(
          this.api.hap.Service.Thermostat,
        );

      if (!service) {
        continue;
      }

      service.updateCharacteristic(
        characteristic.StatusActive,
        false,
      );

      service.updateCharacteristic(
        characteristic.StatusFault,
        characteristic.StatusFault.GENERAL_FAULT,
      );

      const error =
        new this.api.hap.HapStatusError(
          this.api.hap.HAPStatus
            .SERVICE_COMMUNICATION_FAILURE,
        );

      for (const type of [
        characteristic.CurrentTemperature,
        characteristic.CurrentRelativeHumidity,
        characteristic.BatteryLevel,
      ]) {
        if (service.testCharacteristic(type)) {
          service.getCharacteristic(type)
            .updateValue(error);
        }
      }

      count += 1;
    }

    this.log.warn(
      `${count} accessoires Home Assistant marqués indisponibles`,
    );
  }

  public updateTemperature(
    deviceId: string,
    value: number,
  ): boolean {
    const accessory =
      this.climateAccessoriesByDeviceId.get(
        deviceId,
      );

    if (!accessory) {
      return false;
    }

    accessory.updateTemperature(value);

    return true;
  }

  public updateHumidity(
    deviceId: string,
    value: number,
  ): boolean {
    const accessory =
      this.climateAccessoriesByDeviceId.get(
        deviceId,
      );

    if (!accessory) {
      return false;
    }

    accessory.updateHumidity(value);

    return true;
  }

  public updateBattery(
    deviceId: string,
    value: number,
  ): boolean {
    const accessory =
      this.climateAccessoriesByDeviceId.get(
        deviceId,
      );

    if (!accessory) {
      return false;
    }

    accessory.updateBattery(value);

    return true;
  }

  public updateEntity(
    entityId: string,
    value: number,
    unit?: unknown,
  ): boolean {
    const accessory =
      this.entityIndex.getAccessory(
        entityId,
      );

    if (!accessory) {
      return false;
    }

    const deviceId =
      this.entityIndex.getDeviceId(entityId);

    const device = deviceId
      ? this.accessories
        .get(this.getClimateAccessoryUUID(deviceId))
        ?.context.device as ClimateDevice | undefined
      : undefined;

    const normalizedValue =
      device?.temperatureEntity === entityId
        ? normalizeTemperature(value, unit)
        : value;

    if (normalizedValue === undefined) {
      return false;
    }

    accessory.updateEntity(
      entityId,
      normalizedValue,
    );

    return true;
  }

  public updateAvailability(
    entityId: string,
    available: boolean,
  ): boolean {
    const accessory =
      this.entityIndex.getAccessory(
        entityId,
      );

    const deviceId =
      this.entityIndex.getDeviceId(
        entityId,
      );

    if (
      !accessory ||
      !deviceId
    ) {
      return false;
    }

    accessory.updateAvailability(
      entityId,
      available,
    );

    const device = this.accessories
      .get(this.getClimateAccessoryUUID(deviceId))
      ?.context.device as ClimateDevice | undefined;

    if (device?.temperatureEntity === entityId) {
      void this.catalogManager
        .setAvailability(
          deviceId,
          available,
        )
        .catch(error => {
          this.log.error(
            `Impossible de mettre à jour la disponibilité de ${deviceId} :`,
            error instanceof Error
              ? error.message
              : String(error),
          );
        });
    }

    return true;
  }

  public removeObsoleteAccessories():
    void {
    const obsoleteAccessories:
      PlatformAccessory[] = [];

    for (
      const [uuid, accessory]
      of this.accessories
    ) {

      const device =
        accessory.context.device as
        PublishedClimateDevice | undefined;

      if (device?.source === 'matter') {
        continue;
      }

      if (
        this.activeAccessoryUUIDs.has(
          uuid,
        )
      ) {
        continue;
      }

      obsoleteAccessories.push(
        accessory,
      );

      this.accessories.delete(
        uuid,
      );

      this.entityIndex.removeAccessory(
        uuid,
      );

      this.log.info(
        `Suppression de l’accessoire obsolète : ${accessory.displayName}`,
      );
    }

    if (
      obsoleteAccessories.length === 0
    ) {
      return;
    }

    this.api.unregisterPlatformAccessories(
      PLUGIN_NAME,
      PLATFORM_NAME,
      obsoleteAccessories,
    );
  }

  public clearDiscoveryState(
    source: string,
  ): void {
    for (
      const uuid
      of [...this.activeAccessoryUUIDs]
    ) {
      const accessory =
      this.accessories.get(uuid);

      const device =
      accessory?.context.device as
        PublishedClimateDevice | undefined;

      if (
        device?.source &&
      device.source !== source
      ) {
        continue;
      }

      this.activeAccessoryUUIDs.delete(
        uuid,
      );
    }

    this.entityIndex.clear();

    for (
      const deviceId
      of [
        ...this.climateAccessoriesByDeviceId
          .keys(),
      ]
    ) {
      const uuid =
      this.getClimateAccessoryUUID(
        deviceId,
      );

      const accessory =
      this.accessories.get(uuid);

      const device =
      accessory?.context.device as
        PublishedClimateDevice | undefined;

      if (
        device?.source &&
      device.source !== source
      ) {
        continue;
      }

      this.climateAccessoriesByDeviceId
        .delete(deviceId);
    }
  }

  private markClimateAccessoryMissing(
    deviceId: string,
  ): boolean {
    const uuid =
      this.getClimateAccessoryUUID(
        deviceId,
      );

    const accessory =
      this.accessories.get(
        uuid,
      );

    if (!accessory) {
      this.log.warn(
        `Impossible de conserver la tuile manquante : ${deviceId}`,
      );

      return false;
    }

    const device =
      accessory.context.device as
      ClimateDevice | undefined;

    if (
      !device ||
      device.id !== deviceId ||
      typeof device.temperatureEntity !==
      'string'
    ) {
      this.log.warn(
        `Contexte climatique invalide pour la tuile manquante : ${accessory.displayName}`,
      );

      return false;
    }

    this.activeAccessoryUUIDs.add(
      uuid,
    );

    this.entityIndex.removeAccessory(
      uuid,
    );

    const climateAccessory =
      this.accessoryFactory
        .createClimateAccessory(
          device,
          accessory,
        );

    this.climateAccessoriesByDeviceId.set(
      device.id,
      climateAccessory,
    );

    for (
      const entityId
      of this.getClimateEntityIds(
        device,
      )
    ) {
      this.entityIndex.register(
        entityId,
        device.id,
        uuid,
        climateAccessory,
      );

      climateAccessory
        .updateAvailability(
          entityId,
          false,
        );
    }

    void this.catalogManager
      .setAvailability(
        device.id,
        false,
      )
      .catch(error => {
        this.log.error(
          `Impossible de marquer ${device.id} comme indisponible :`,
          error instanceof Error
            ? error.message
            : String(error),
        );
      });

    this.log.info(
      `Tuile conservée comme indisponible : ${accessory.displayName}`,
    );

    return true;
  }

  private logClimateSynchronizationSummary(
    publishedDeviceCount: number,
    unpublishedDeviceCount: number,
    missingDeviceCount: number,
  ): void {
    if (
      publishedDeviceCount > 0
    ) {
      this.log.info(
        `${publishedDeviceCount} accessoires climatiques synchronisés`,
      );
    }

    if (
      unpublishedDeviceCount > 0
    ) {
      this.log.info(
        `${unpublishedDeviceCount} appareils non publiés selon les préférences`,
      );
    }

    if (
      missingDeviceCount > 0
    ) {
      this.log.info(
        `${missingDeviceCount} accessoires climatiques manquants conservés`,
      );
    }
  }

  private createPublishedClimateDevice(
    climateDevice: PublishedClimateDevice,
    catalogDevice: CatalogDevice,
  ): PublishedClimateDevice {
    return {
      ...climateDevice,
      source: catalogDevice.source,
      name:
        catalogDevice.preferences.homeKitName?.trim() ||
        DisplayNameFormatter.format(
          catalogDevice.name,
        ),
    };
  }

  private indexClimateDevices(
    climateDevices: PublishedClimateDevice[],
  ): Map<string, PublishedClimateDevice> {
    return new Map(
      climateDevices.map(
        climateDevice => [
          climateDevice.id,
          climateDevice,
        ],
      ),
    );
  }

  private getClimateEntityIds(
    device: PublishedClimateDevice,
  ): string[] {
    if (
      !('temperatureEntity' in device)
    ) {
      return [];
    }

    const homeAssistantDevice =
      device as ClimateDevice;

    return [
      homeAssistantDevice.temperatureEntity,
      homeAssistantDevice.humidityEntity,
      homeAssistantDevice.batteryEntity,
    ].filter(
      (
        entityId,
      ): entityId is string =>
        typeof entityId === 'string' &&
        entityId.length > 0,
    );
  }

  private getClimateAccessoryUUID(
    deviceId: string,
  ): string {
    return this.api.hap.uuid.generate(
      `sensor-v2:${deviceId}`,
    );
  }
}
