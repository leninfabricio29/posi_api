-- Hora de corte del día operativo (locales que cierran después de medianoche)
ALTER TABLE "Restaurant" ADD COLUMN "businessDayStartHour" INTEGER NOT NULL DEFAULT 0;
