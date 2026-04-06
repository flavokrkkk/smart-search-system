#!/bin/sh
echo ""
echo "============================================"
echo "  Frontend запущен и готов к работе!"
echo "  Порт внутри контейнера: 80"
echo "  Откройте: http://localhost:${EXTERNAL_PORT:-3000}"
echo "============================================"
echo ""
exec nginx -g "daemon off;"
