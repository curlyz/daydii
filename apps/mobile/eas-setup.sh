#!/bin/bash
# Auto-configure EAS with yes responses
echo "Configuring EAS Build..."
printf "y\n" | npx eas project:init