import type { Logging } from 'homebridge';

import type { ClimateDevice } from '../models/climateDevice.js';
import {
  normalizeTemperature,
} from '../homeassistant/temperatureConverter.js';
import {
  DisplayNameFormatter,
} from '../utils/displayNameFormatter.js';

export interface HomeAssistantState {
  entity_id: string;
  state: string;
  attributes?: {
    friendly_name?: unknown;
    unit_of_measurement?: unknown;
  };
}

export class ClimateDeviceManager {
  private readonly initialStates:
    Map<string, string> =
      new Map();

  private readonly friendlyNames:
    Map<string, string> =
      new Map();

  private readonly temperatureUnits:
    Map<string, unknown> =
      new Map();

  constructor(
    private readonly log: Logging,
  ) { }

  public invalidateInitialStates(): void {
    this.initialStates.clear();
    this.temperatureUnits.clear();
  }

  public loadInitialStates(
    states: HomeAssistantState[],
  ): void {
    this.initialStates.clear();
    this.friendlyNames.clear();
    this.temperatureUnits.clear();

    for (const state of states) {
      this.initialStates.set(
        state.entity_id,
        state.state,
      );

      this.temperatureUnits.set(
        state.entity_id,
        state.attributes?.unit_of_measurement,
      );

      const friendlyName =
        state.attributes?.friendly_name;

      if (
        typeof friendlyName === 'string' &&
        friendlyName.trim().length > 0
      ) {
        this.friendlyNames.set(
          state.entity_id,
          friendlyName.trim(),
        );
      }
    }

    this.log.info(
      `${states.length} états initiaux chargés`,
    );
  }

  public prepareClimateDevice(
    device: ClimateDevice,
  ): ClimateDevice {
    const temperatureFriendlyName =
      this.friendlyNames.get(
        device.temperatureEntity,
      );

    const resolvedName =
      temperatureFriendlyName ??
      device.name;

    return {
      id: device.id,

      name:
        DisplayNameFormatter.format(
          resolvedName,
        ),

      temperatureEntity:
        device.temperatureEntity,

      humidityEntity:
        device.humidityEntity,

      batteryEntity:
        device.batteryEntity,

      supportsHumidity:
        device.supportsHumidity,

      supportsBattery:
        device.supportsBattery,

      temperature:
        this.readTemperatureState(
          device.temperatureEntity,
        ),

      humidity:
        device.humidityEntity
          ? this.readNumericState(
            device.humidityEntity,
          )
          : undefined,

      batteryLevel:
        device.batteryEntity
          ? this.readNumericState(
            device.batteryEntity,
          )
          : undefined,

      available:
        this.isEntityAvailable(
          device.temperatureEntity,
        ),

      manufacturer:
        device.manufacturer,

      model:
        device.model,

      softwareVersion:
        device.softwareVersion,

      hardwareVersion:
        device.hardwareVersion,

      serialNumber:
        device.serialNumber,
    };
  }

  private isEntityAvailable(
    entityId: string,
  ): boolean {
    const state =
      this.initialStates.get(
        entityId,
      );

    return (
      state !== undefined &&
      state !== 'unavailable' &&
      state !== 'unknown'
    );
  }

  private readTemperatureState(
    entityId: string,
  ): number | undefined {
    const value =
      this.readNumericState(entityId);

    if (value === undefined) {
      return undefined;
    }

    return normalizeTemperature(
      value,
      this.temperatureUnits.get(entityId),
    );
  }

  private readNumericState(
    entityId: string,
  ): number | undefined {
    const rawValue =
      this.initialStates.get(
        entityId,
      );

    if (
      rawValue === undefined
    ) {
      return undefined;
    }

    const value =
      Number(rawValue);

    return Number.isFinite(value)
      ? value
      : undefined;
  }
}