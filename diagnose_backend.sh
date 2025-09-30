#!/bin/bash

echo "🔍 Enhanced ExpenseEZ Backend Diagnostic"
echo "========================================"

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${BLUE}1. Checking if backend server is running...${NC}"
if lsof -i :8000 > /dev/null 2>&1; then
    echo -e "${GREEN}✓ Server is running on port 8000${NC}"
    lsof -i :8000
else
    echo -e "${RED}✗ No server found on port 8000${NC}"
fi

echo ""
echo -e "${BLUE}2. Testing localhost connectivity...${NC}"
if curl -s -o /dev/null -w "%{http_code}" http://localhost:8000/api/expenses/ | grep -q "401"; then
    echo -e "${GREEN}✓ localhost:8000 is accessible${NC}"
else
    echo -e "${RED}✗ localhost:8000 is not accessible${NC}"
fi

echo ""
echo -e "${BLUE}3. Testing 127.0.0.1 connectivity...${NC}"
if curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:8000/api/expenses/ | grep -q "401"; then
    echo -e "${GREEN}✓ 127.0.0.1:8000 is accessible${NC}"
else
    echo -e "${RED}✗ 127.0.0.1:8000 is not accessible${NC}"
fi

echo ""
echo -e "${BLUE}4. Testing admin panel...${NC}"
ADMIN_STATUS=$(curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:8000/admin/)
if [ "$ADMIN_STATUS" = "302" ] || [ "$ADMIN_STATUS" = "200" ]; then
    echo -e "${GREEN}✓ Admin panel is accessible (HTTP $ADMIN_STATUS)${NC}"
else
    echo -e "${RED}✗ Admin panel issue (HTTP $ADMIN_STATUS)${NC}"
fi

echo ""
echo -e "${BLUE}5. Testing network interfaces...${NC}"
echo "Available network interfaces:"
ifconfig | grep "inet " | grep -v "127.0.0.1"

echo ""
echo -e "${BLUE}6. Checking Django server logs...${NC}"
echo "Recent server activity:"
echo "(Check the terminal where you ran 'python manage.py runserver')"

echo ""
echo -e "${YELLOW}🔧 Troubleshooting Steps:${NC}"
echo "1. Try accessing: http://127.0.0.1:8000/admin/"
echo "2. Try accessing: http://localhost:8000/admin/"
echo "3. Clear browser cache and cookies"
echo "4. Try incognito/private browsing mode"
echo "5. Check if any firewall is blocking the connection"

echo ""
echo -e "${BLUE}📋 Current Server Status:${NC}"
echo "Backend: http://127.0.0.1:8000 (Django)"
echo "Frontend: http://localhost:5173 (Vite)"
echo "Test Page: http://localhost:8080/backend_test.html"

echo ""
echo -e "${GREEN}🎯 Direct Links to Try:${NC}"
echo "Admin Panel: http://127.0.0.1:8000/admin/"
echo "API Test: http://127.0.0.1:8000/api/expenses/"
echo "Frontend: http://localhost:5173/"
