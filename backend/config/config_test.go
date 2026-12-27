package config

import "testing"

func TestLoadNeedsStrongSecret(t *testing.T) {
	for _, secret := range []string{"", "short"} {
		t.Setenv("JWT_SECRET", secret)
		if _, err := Load(); err == nil {
			t.Errorf("Load accepted the secret %q", secret)
		}
	}
	t.Setenv("JWT_SECRET", "0123456789abcdef0123456789abcdef")
	cfg, err := Load()
	if err != nil {
		t.Fatal(err)
	}
	if cfg.Port != "8080" {
		t.Errorf("port: %s", cfg.Port)
	}
}
