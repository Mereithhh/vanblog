#!/usr/bin/env node
const { createOtaSupervisor } = require('./ota-supervisor');

const supervisor = createOtaSupervisor();
supervisor.start();
