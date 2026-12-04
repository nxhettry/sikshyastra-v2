-- TransportLocation
CREATE TABLE "TransportLocation" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "nameNp" TEXT,
    "district" TEXT,
    "description" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TransportLocation_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "TransportLocation_name_key" ON "TransportLocation"("name");
CREATE INDEX "TransportLocation_isActive_name_idx" ON "TransportLocation"("isActive", "name");

-- TransportRoute
CREATE TABLE "TransportRoute" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT,
    "startLocationId" TEXT NOT NULL,
    "endLocationId" TEXT NOT NULL,
    "description" TEXT,
    "distanceKm" DOUBLE PRECISION,
    "estimatedMinutes" INTEGER,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TransportRoute_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "TransportRoute_code_key" ON "TransportRoute"("code");
CREATE INDEX "TransportRoute_startLocationId_endLocationId_idx" ON "TransportRoute"("startLocationId", "endLocationId");
CREATE INDEX "TransportRoute_isActive_idx" ON "TransportRoute"("isActive");

ALTER TABLE "TransportRoute"
  ADD CONSTRAINT "TransportRoute_startLocationId_fkey"
  FOREIGN KEY ("startLocationId") REFERENCES "TransportLocation"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "TransportRoute"
  ADD CONSTRAINT "TransportRoute_endLocationId_fkey"
  FOREIGN KEY ("endLocationId") REFERENCES "TransportLocation"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;

-- TransportRouteStop
CREATE TABLE "TransportRouteStop" (
    "id" TEXT NOT NULL,
    "routeId" TEXT NOT NULL,
    "locationId" TEXT NOT NULL,
    "sequence" INTEGER NOT NULL,
    "pickupTime" TEXT,
    "dropTime" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TransportRouteStop_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "TransportRouteStop_routeId_locationId_key" ON "TransportRouteStop"("routeId", "locationId");
CREATE UNIQUE INDEX "TransportRouteStop_routeId_sequence_key" ON "TransportRouteStop"("routeId", "sequence");
CREATE INDEX "TransportRouteStop_routeId_sequence_idx" ON "TransportRouteStop"("routeId", "sequence");

ALTER TABLE "TransportRouteStop"
  ADD CONSTRAINT "TransportRouteStop_routeId_fkey"
  FOREIGN KEY ("routeId") REFERENCES "TransportRoute"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "TransportRouteStop"
  ADD CONSTRAINT "TransportRouteStop_locationId_fkey"
  FOREIGN KEY ("locationId") REFERENCES "TransportLocation"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;

-- TransportRouteFare
CREATE TABLE "TransportRouteFare" (
    "id" TEXT NOT NULL,
    "routeId" TEXT NOT NULL,
    "fromStopId" TEXT NOT NULL,
    "toStopId" TEXT NOT NULL,
    "monthlyFare" DOUBLE PRECISION NOT NULL,
    "oneWayFare" DOUBLE PRECISION,
    "twoWayFare" DOUBLE PRECISION,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TransportRouteFare_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "TransportRouteFare_routeId_fromStopId_toStopId_key" ON "TransportRouteFare"("routeId", "fromStopId", "toStopId");
CREATE INDEX "TransportRouteFare_routeId_idx" ON "TransportRouteFare"("routeId");

ALTER TABLE "TransportRouteFare"
  ADD CONSTRAINT "TransportRouteFare_routeId_fkey"
  FOREIGN KEY ("routeId") REFERENCES "TransportRoute"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "TransportRouteFare"
  ADD CONSTRAINT "TransportRouteFare_fromStopId_fkey"
  FOREIGN KEY ("fromStopId") REFERENCES "TransportRouteStop"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "TransportRouteFare"
  ADD CONSTRAINT "TransportRouteFare_toStopId_fkey"
  FOREIGN KEY ("toStopId") REFERENCES "TransportRouteStop"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

-- TransportVehicle
CREATE TABLE "TransportVehicle" (
    "id" TEXT NOT NULL,
    "registrationNo" TEXT NOT NULL,
    "nickname" TEXT,
    "vehicleType" TEXT NOT NULL,
    "seatCapacity" INTEGER NOT NULL,
    "manufacturer" TEXT,
    "modelName" TEXT,
    "modelYear" INTEGER,
    "color" TEXT,
    "bluebookNumber" TEXT,
    "insuranceProvider" TEXT,
    "insuranceExpiry" TIMESTAMP(3),
    "permitExpiry" TIMESTAMP(3),
    "pollutionExpiry" TIMESTAMP(3),
    "notes" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "routeId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TransportVehicle_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "TransportVehicle_registrationNo_key" ON "TransportVehicle"("registrationNo");
CREATE INDEX "TransportVehicle_routeId_isActive_idx" ON "TransportVehicle"("routeId", "isActive");
CREATE INDEX "TransportVehicle_isActive_idx" ON "TransportVehicle"("isActive");

ALTER TABLE "TransportVehicle"
  ADD CONSTRAINT "TransportVehicle_routeId_fkey"
  FOREIGN KEY ("routeId") REFERENCES "TransportRoute"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

-- TransportStaff
CREATE TABLE "TransportStaff" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "fullname" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "licenseNumber" TEXT,
    "licenseExpiry" TIMESTAMP(3),
    "joinedOn" TIMESTAMP(3),
    "address" TEXT,
    "emergencyContact" TEXT,
    "notes" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TransportStaff_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "TransportStaff_userId_key" ON "TransportStaff"("userId");
CREATE INDEX "TransportStaff_role_isActive_idx" ON "TransportStaff"("role", "isActive");

ALTER TABLE "TransportStaff"
  ADD CONSTRAINT "TransportStaff_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

-- TransportStaffAssignment
CREATE TABLE "TransportStaffAssignment" (
    "id" TEXT NOT NULL,
    "staffId" TEXT NOT NULL,
    "vehicleId" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "assignedFrom" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "assignedTo" TIMESTAMP(3),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TransportStaffAssignment_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "TransportStaffAssignment_vehicleId_isActive_idx" ON "TransportStaffAssignment"("vehicleId", "isActive");
CREATE INDEX "TransportStaffAssignment_staffId_isActive_idx" ON "TransportStaffAssignment"("staffId", "isActive");

ALTER TABLE "TransportStaffAssignment"
  ADD CONSTRAINT "TransportStaffAssignment_staffId_fkey"
  FOREIGN KEY ("staffId") REFERENCES "TransportStaff"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "TransportStaffAssignment"
  ADD CONSTRAINT "TransportStaffAssignment_vehicleId_fkey"
  FOREIGN KEY ("vehicleId") REFERENCES "TransportVehicle"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

-- TransportSubscription
CREATE TABLE "TransportSubscription" (
    "id" TEXT NOT NULL,
    "studentUserId" TEXT NOT NULL,
    "routeId" TEXT NOT NULL,
    "pickupStopId" TEXT NOT NULL,
    "dropStopId" TEXT NOT NULL,
    "monthlyFare" DOUBLE PRECISION NOT NULL,
    "startDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endDate" TIMESTAMP(3),
    "status" TEXT NOT NULL DEFAULT 'active',
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TransportSubscription_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "TransportSubscription_routeId_status_idx" ON "TransportSubscription"("routeId", "status");
CREATE INDEX "TransportSubscription_studentUserId_status_idx" ON "TransportSubscription"("studentUserId", "status");

ALTER TABLE "TransportSubscription"
  ADD CONSTRAINT "TransportSubscription_studentUserId_fkey"
  FOREIGN KEY ("studentUserId") REFERENCES "User"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "TransportSubscription"
  ADD CONSTRAINT "TransportSubscription_routeId_fkey"
  FOREIGN KEY ("routeId") REFERENCES "TransportRoute"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "TransportSubscription"
  ADD CONSTRAINT "TransportSubscription_pickupStopId_fkey"
  FOREIGN KEY ("pickupStopId") REFERENCES "TransportRouteStop"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "TransportSubscription"
  ADD CONSTRAINT "TransportSubscription_dropStopId_fkey"
  FOREIGN KEY ("dropStopId") REFERENCES "TransportRouteStop"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;
