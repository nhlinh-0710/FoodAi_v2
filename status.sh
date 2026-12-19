#!/usr/bin/env bash
source "$(dirname "$0")/scripts/common.sh"
compose ps -a
compose port frontend 8080
