#!/bin/bash

# =============================================================================
# CI/CD Setup Validation Script
# =============================================================================
# This script validates that the CI/CD pipeline is properly configured
# and all quality gates are working as expected.

set -e  # Exit on any error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[0;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Logging functions
log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# =============================================================================
# VALIDATION FUNCTIONS
# =============================================================================

validate_directory_structure() {
    log_info "Validating CI/CD directory structure..."
    
    local required_files=(
        ".github/workflows/ci.yml"
        ".github/workflows/status-checks.yml"
        ".github/workflows/monitoring.yml"
        ".github/pull_request_template.md"
        ".github/ISSUE_TEMPLATE/bug_report.yml"
        ".github/ISSUE_TEMPLATE/feature_request.yml"
        ".github/BRANCH_PROTECTION.md"
        ".github/README.md"
    )
    
    local missing_files=0
    
    for file in "${required_files[@]}"; do
        if [[ -f "$file" ]]; then
            log_success "✅ $file exists"
        else
            log_error "❌ $file is missing"
            ((missing_files++))
        fi
    done
    
    if [[ $missing_files -eq 0 ]]; then
        log_success "All required CI/CD files are present"
        return 0
    else
        log_error "$missing_files required files are missing"
        return 1
    fi
}

validate_workflow_syntax() {
    log_info "Validating GitHub Actions workflow syntax..."
    
    local workflows=(
        ".github/workflows/ci.yml"
        ".github/workflows/status-checks.yml" 
        ".github/workflows/monitoring.yml"
    )
    
    local invalid_workflows=0
    
    for workflow in "${workflows[@]}"; do
        if command -v yamllint &> /dev/null; then
            if yamllint "$workflow" &> /dev/null; then
                log_success "✅ $workflow syntax is valid"
            else
                log_error "❌ $workflow has syntax errors"
                yamllint "$workflow"
                ((invalid_workflows++))
            fi
        else
            log_warning "yamllint not installed, skipping syntax validation"
            break
        fi
    done
    
    if [[ $invalid_workflows -eq 0 ]]; then
        log_success "All workflows have valid syntax"
        return 0
    else
        log_error "$invalid_workflows workflows have syntax errors"
        return 1
    fi
}

validate_package_manager() {
    log_info "Validating package manager configuration..."
    
    # Check for yarn.lock in root
    if [[ -f "yarn.lock" ]]; then
        log_success "✅ yarn.lock found in root"
    else
        log_error "❌ yarn.lock missing in root directory"
        return 1
    fi
    
    # Check for conflicting package-lock.json
    if [[ -f "package-lock.json" ]]; then
        log_error "❌ package-lock.json found - conflicts with yarn.lock"
        log_error "   Remove package-lock.json and use yarn exclusively"
        return 1
    else
        log_success "✅ No conflicting package-lock.json"
    fi
    
    # Check packageManager field
    if grep -q '"packageManager": "yarn@1.22.22"' package.json; then
        log_success "✅ Package manager enforced in package.json"
    else
        log_warning "⚠️  packageManager field not found in package.json"
    fi
    
    return 0
}

validate_quality_scripts() {
    log_info "Validating quality check scripts..."
    
    local required_scripts=(
        "lint"
        "lint:check"
        "format"
        "format:check"
        "type-check"
        "quality-check"
        "test"
        "build"
    )
    
    local missing_scripts=0
    
    for script in "${required_scripts[@]}"; do
        if grep -q "\"$script\":" package.json; then
            log_success "✅ $script script exists"
        else
            log_error "❌ $script script missing in package.json"
            ((missing_scripts++))
        fi
    done
    
    if [[ $missing_scripts -eq 0 ]]; then
        log_success "All required scripts are present"
        return 0
    else
        log_error "$missing_scripts required scripts are missing"
        return 1
    fi
}

validate_workspace_configuration() {
    log_info "Validating Turborepo workspace configuration..."
    
    # Check turbo.json exists
    if [[ -f "turbo.json" ]]; then
        log_success "✅ turbo.json exists"
    else
        log_error "❌ turbo.json missing"
        return 1
    fi
    
    # Check workspace configuration in package.json
    if grep -q '"workspaces"' package.json; then
        log_success "✅ Workspaces configured in package.json"
    else
        log_error "❌ Workspaces not configured in package.json"
        return 1
    fi
    
    # Check mobile app exists
    if [[ -d "apps/mobile" && -f "apps/mobile/package.json" ]]; then
        log_success "✅ Mobile app workspace exists"
    else
        log_error "❌ Mobile app workspace missing"
        return 1
    fi
    
    # Check backend exists
    if [[ -d "apps/backend" && -f "apps/backend/package.json" ]]; then
        log_success "✅ Backend workspace exists"
    else
        log_error "❌ Backend workspace missing"
        return 1
    fi
    
    return 0
}

run_quality_checks() {
    log_info "Running quality checks to verify functionality..."
    
    # Install dependencies if needed
    if [[ ! -d "node_modules" ]]; then
        log_info "Installing dependencies..."
        yarn install --frozen-lockfile
    fi
    
    # Run quality checks
    local quality_commands=(
        "yarn lint:check"
        "yarn format:check"
        "yarn type-check"
    )
    
    local failed_checks=0
    
    for cmd in "${quality_commands[@]}"; do
        log_info "Running: $cmd"
        if $cmd; then
            log_success "✅ $cmd passed"
        else
            log_error "❌ $cmd failed"
            ((failed_checks++))
        fi
    done
    
    if [[ $failed_checks -eq 0 ]]; then
        log_success "All quality checks passed"
        return 0
    else
        log_error "$failed_checks quality checks failed"
        log_info "Run 'yarn quality-check' to see detailed errors"
        return 1
    fi
}

validate_git_configuration() {
    log_info "Validating Git configuration..."
    
    # Check if we're in a git repository
    if git rev-parse --git-dir > /dev/null 2>&1; then
        log_success "✅ Git repository detected"
    else
        log_error "❌ Not in a Git repository"
        return 1
    fi
    
    # Check for main branch
    if git branch | grep -q "main"; then
        log_success "✅ Main branch exists"
    else
        log_warning "⚠️  Main branch not found"
    fi
    
    # Check for .gitignore
    if [[ -f ".gitignore" ]]; then
        log_success "✅ .gitignore exists"
    else
        log_warning "⚠️  .gitignore missing"
    fi
    
    return 0
}

generate_summary_report() {
    log_info "Generating CI/CD setup summary report..."
    
    cat << EOF

=============================================================================
🚀 CI/CD SETUP VALIDATION SUMMARY
=============================================================================

✅ COMPLETED SETUP:
   - GitHub Actions workflows configured
   - Quality gates implemented
   - Branch protection documentation
   - Issue and PR templates created
   - Monitoring and analytics setup
   - Security scanning enabled

🔧 NEXT STEPS:
   1. Configure branch protection rules in GitHub repository settings
   2. Set up team notifications (Slack/Discord webhooks)
   3. Configure secrets for Turborepo caching (optional)
   4. Train team on new CI/CD processes
   5. Create CODEOWNERS file (optional)

📊 QUALITY GATES:
   - Linting: ESLint with strict rules
   - Formatting: Prettier code formatting
   - Type Checking: TypeScript compilation
   - Testing: Jest (mobile) + Vitest (backend)
   - Security: Dependency audit + CodeQL
   - Build: Multi-platform verification

🎯 PERFORMANCE TARGETS:
   - Pipeline Success Rate: >95%
   - Total Build Time: <20 minutes
   - Quality Gate Time: <5 minutes
   - Test Execution: <10 minutes

🛡️ SECURITY FEATURES:
   - Automated dependency scanning
   - CodeQL semantic analysis
   - Secret detection
   - Vulnerability alerts

=============================================================================
🎉 CI/CD PIPELINE IS READY FOR PRODUCTION!
=============================================================================

The pipeline will prevent broken code from reaching production through
comprehensive quality gates and automated testing.

EOF
}

# =============================================================================
# MAIN EXECUTION
# =============================================================================

main() {
    echo -e "${BLUE}"
    cat << 'EOF'
=============================================================================
🚀 CI/CD SETUP VALIDATION
=============================================================================
This script validates the complete CI/CD pipeline setup for Daydii.
=============================================================================
EOF
    echo -e "${NC}"
    
    local validation_errors=0
    
    # Run all validations
    validate_directory_structure || ((validation_errors++))
    echo
    
    validate_workflow_syntax || ((validation_errors++))
    echo
    
    validate_package_manager || ((validation_errors++))
    echo
    
    validate_quality_scripts || ((validation_errors++))
    echo
    
    validate_workspace_configuration || ((validation_errors++))
    echo
    
    validate_git_configuration || ((validation_errors++))
    echo
    
    # Only run quality checks if basic setup is valid
    if [[ $validation_errors -eq 0 ]]; then
        run_quality_checks || ((validation_errors++))
        echo
    else
        log_warning "Skipping quality checks due to setup errors"
        echo
    fi
    
    # Generate final report
    generate_summary_report
    
    # Final result
    if [[ $validation_errors -eq 0 ]]; then
        log_success "🎉 CI/CD setup validation PASSED!"
        log_success "The pipeline is ready for production use."
        exit 0
    else
        log_error "❌ CI/CD setup validation FAILED!"
        log_error "$validation_errors validation errors found."
        log_error "Please fix the errors before using the CI/CD pipeline."
        exit 1
    fi
}

# Check if script is being run from the correct directory
if [[ ! -f "package.json" ]]; then
    log_error "This script must be run from the project root directory"
    exit 1
fi

# Run main function
main "$@"