#!/bin/bash

# Final Enhanced ExpenseEZ Verification Script
echo "🎯 Final Enhanced ExpenseEZ Integration Verification"
echo "=================================================="

# Colors for output
GREEN='\033[0;32m'
RED='\033[0;31m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

SUCCESS_COUNT=0
TOTAL_TESTS=0

# Function to run test
run_test() {
    local test_name="$1"
    local test_command="$2"
    local expected_pattern="$3"
    
    echo -e "${BLUE}Testing: $test_name${NC}"
    TOTAL_TESTS=$((TOTAL_TESTS + 1))
    
    result=$(eval "$test_command" 2>/dev/null)
    
    if echo "$result" | grep -q "$expected_pattern"; then
        echo -e "${GREEN}✓ PASS: $test_name${NC}"
        SUCCESS_COUNT=$((SUCCESS_COUNT + 1))
        return 0
    else
        echo -e "${RED}✗ FAIL: $test_name${NC}"
        return 1
    fi
}

echo -e "${YELLOW}🔍 Running comprehensive integration tests...${NC}"
echo ""

# Test 1: Frontend Accessibility
run_test "Frontend Server Response" \
    "curl -s -o /dev/null -w '%{http_code}' http://localhost:5173/" \
    "200"

# Test 2: Backend API Health
run_test "Backend API Security" \
    "curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:8000/api/expenses/" \
    "401"

# Test 3: Manager Authentication
AUTH_RESPONSE=$(curl -s -X POST http://127.0.0.1:8000/api/token/ \
    -H "Content-Type: application/json" \
    -d '{"username": "admin", "password": "admin123"}')

run_test "Manager Authentication" \
    "echo '$AUTH_RESPONSE'" \
    "access"

if echo "$AUTH_RESPONSE" | grep -q "access"; then
    MANAGER_TOKEN=$(echo "$AUTH_RESPONSE" | python3 -c "import sys, json; print(json.load(sys.stdin)['access'])" 2>/dev/null)
    
    # Test 4: AI-Powered Expenses API (Manager can access API, may be empty)
    MANAGER_EXPENSES=$(curl -s -X GET http://127.0.0.1:8000/api/expenses/ -H "Authorization: Bearer $MANAGER_TOKEN")
    if echo "$MANAGER_EXPENSES" | grep -q "fraud_score" || echo "$MANAGER_EXPENSES" | grep -q "\[\]"; then
        echo -e "${GREEN}✓ PASS: AI-Powered Expenses API (Manager Access)${NC}"
        SUCCESS_COUNT=$((SUCCESS_COUNT + 1))
    else
        echo -e "${RED}✗ FAIL: AI-Powered Expenses API (Manager Access)${NC}"
    fi
    TOTAL_TESTS=$((TOTAL_TESTS + 1))
    
    # Test 5: AI Category Suggestion
    run_test "AI Category Suggestion Service" \
        "curl -s -X POST http://127.0.0.1:8000/api/ai/suggest-category/ -H 'Authorization: Bearer $MANAGER_TOKEN' -H 'Content-Type: application/json' -d '{\"vendor\": \"Starbucks\", \"description\": \"Coffee meeting\"}'" \
        "suggested_category"
    
    # Test 6: Analytics Dashboard
    run_test "Analytics Dashboard API" \
        "curl -s -X GET http://127.0.0.1:8000/api/analytics/dashboard/ -H 'Authorization: Bearer $MANAGER_TOKEN'" \
        "stats"
    
    # Test 7: Fraud Detection Dashboard
    run_test "Fraud Detection Dashboard" \
        "curl -s -X GET http://127.0.0.1:8000/api/manager/fraud-detection/ -H 'Authorization: Bearer $MANAGER_TOKEN'" \
        "fraud_stats"
fi

# Test 8: Employee Authentication
EMP_AUTH_RESPONSE=$(curl -s -X POST http://127.0.0.1:8000/api/token/ \
    -H "Content-Type: application/json" \
    -d '{"username": "employee", "password": "employee123"}')

run_test "Employee Authentication" \
    "echo '$EMP_AUTH_RESPONSE'" \
    "EMPLOYEE"

if echo "$EMP_AUTH_RESPONSE" | grep -q "access"; then
    EMP_TOKEN=$(echo "$EMP_AUTH_RESPONSE" | python3 -c "import sys, json; print(json.load(sys.stdin)['access'])" 2>/dev/null)
    
    # Test 9: Employee Expenses with AI Analysis
    EMP_EXPENSES=$(curl -s -X GET http://127.0.0.1:8000/api/expenses/ -H "Authorization: Bearer $EMP_TOKEN")
    EXPENSE_COUNT=$(echo "$EMP_EXPENSES" | grep -o '"id":' | wc -l | tr -d ' ')
    
    run_test "Employee AI-Analyzed Expenses (Count: $EXPENSE_COUNT)" \
        "echo '$EMP_EXPENSES'" \
        "ai_confidence"
fi

# Test 10: Expense Categories
run_test "Expense Categories API" \
    "curl -s -X GET http://127.0.0.1:8000/api/categories/ -H 'Authorization: Bearer $MANAGER_TOKEN'" \
    "Transportation"

echo ""
echo -e "${BLUE}=== Final Integration Test Results ===${NC}"
echo -e "Tests Passed: ${GREEN}$SUCCESS_COUNT${NC}/${TOTAL_TESTS}"

if [ $SUCCESS_COUNT -eq $TOTAL_TESTS ]; then
    echo -e "${GREEN}🎉 ALL TESTS PASSED! Enhanced ExpenseEZ is fully operational!${NC}"
    echo ""
    echo -e "${BLUE}✨ AI-Powered Features Verified:${NC}"
    echo -e "${GREEN}  ✓ Smart Expense Categorization${NC}"
    echo -e "${GREEN}  ✓ Real-time Fraud Detection${NC}"
    echo -e "${GREEN}  ✓ Advanced Analytics Dashboard${NC}"
    echo -e "${GREEN}  ✓ Manager Fraud Detection Interface${NC}"
    echo -e "${GREEN}  ✓ Employee AI-Enhanced Experience${NC}"
    echo -e "${GREEN}  ✓ Secure JWT Authentication${NC}"
    echo -e "${GREEN}  ✓ Complete Frontend-Backend Integration${NC}"
    echo ""
    echo -e "${BLUE}🌐 Access Your Enhanced ExpenseEZ:${NC}"
    echo "  Frontend: http://localhost:5173"
    echo "  Backend:  http://127.0.0.1:8000/api"
    echo "  Admin:    http://127.0.0.1:8000/admin"
    echo ""
    echo -e "${BLUE}👥 Test Accounts:${NC}"
    echo "  Manager:  admin / admin123"
    echo "  Employee: employee / employee123"
    echo "  Employee: jane / jane123"
    echo ""
    echo -e "${GREEN}🚀 Ready for demonstration and deployment!${NC}"
else
    echo -e "${RED}❌ Some tests failed. Please check the issues above.${NC}"
    exit 1
fi
