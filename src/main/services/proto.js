// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Chargement des schémas gRPC du SDK (copiés dans ../proto).
const path = require("path");
const grpc = require("@grpc/grpc-js");
const protoLoader = require("@grpc/proto-loader");

const PROTO_ROOT = path.join(__dirname, "..", "..", "..", "proto");

const definition = protoLoader.loadSync("sc/game/telemetry/v1/api.proto", {
  includeDirs: [PROTO_ROOT],
  keepCase: true,
  longs: Number, // aUEC, horodatages : tiennent dans un double
  enums: String, // "VEHICLE_MASTER_MODE_SCM" plutôt que 2
  defaults: true, // champs scalaires absents => valeur par défaut, messages absents => null
  oneofs: true,
});

const pkg = grpc.loadPackageDefinition(definition).sc.game.telemetry.v1;

module.exports = { grpc, pkg, GameTelemetryService: pkg.GameTelemetryService };
