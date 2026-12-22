#pragma once

#include "CoreMinimal.h"
#include "GameFramework/HUD.h"
#include "FC28HUD.generated.h"

UCLASS()
class FC28_API AFC28HUD : public AHUD
{
    GENERATED_BODY()

public:
    virtual void DrawHUD() override;
};
